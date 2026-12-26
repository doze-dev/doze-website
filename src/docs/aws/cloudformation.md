---
title: CloudFormation, SAM and the CDK
lead: Deploy the template you have. The buckets, queues and functions in it are made on your computer, and what doze-cloud can't make doesn't stop the rest.
---

A template lists what your program needs from AWS, and CloudFormation makes it. If you have one for production, it's the best description of your project there is. Use it here as well, and you also find its mistakes here.

## A template

```yaml
# shop.yaml
Parameters:
  Tries: { Type: Number, Default: 5 }
Resources:
  FailedPicks:
    Type: AWS::SQS::Queue
  PickLists:
    Type: AWS::SQS::Queue
    Properties:
      RedrivePolicy:
        deadLetterTargetArn: !GetAtt FailedPicks.Arn
        maxReceiveCount: !Ref Tries
  Photos:
    Type: AWS::S3::Bucket
  Customers:
    Type: AWS::Cognito::UserPool
Outputs:
  PickListsUrl: { Value: !Ref PickLists }
```

With the `aws` command, as always:

```sh
$ aws cloudformation deploy --template-file shop.yaml \
    --stack-name shop
```

If you built doze-cloud yourself, its own command does the same and shows each step:

```sh
$ doze-aws apply shop.yaml --stack shop --param Tries=3
  Creating shop from shop.yaml
    …
  ✓ shop CREATE_COMPLETE in 0.2s

    outputs
    PickListsUrl  http://127.0.0.1:4566/000000000000/shop-PickLists-…
```

Run it again after a change, and only the difference is made. If there's none, it says `nothing to change`. If something fails, everything is put back as it was, the cause is printed, and the exit code is 1.

`doze-aws --template shop.yaml` applies it at every start. `doze-aws export --stack shop` prints the template a stack was made from; `--processed` shows it with everything filled in.

In a doze project, a [task](/docs/aws/functions/#in-a-doze-project) can deploy the template before your code starts.

## What it can't make

doze-cloud has no Cognito, so it can't make the `Customers` of this template. It says so and goes on:

```text
Customers  AWS::Cognito::UserPool  CREATE_COMPLETE
  Not created: doze-cloud does not run Cognito. CloudFormation
  accepted the resource without making it; Ref and Fn::GetAtt give
  placeholders.
```

A real template nearly always has something of the kind: a load balancer, a certificate, a web address. Stopping there would help nobody. The placeholder is an address that can't work, so a program that uses it fails plainly.

> Look for `Not created` after the first deployment. It's in the output, in the log, and on the stack's page in the console.

| | |
|---|---|
| **Made** | 85 types: of S3, SQS, SNS, DynamoDB, Lambda, API Gateway, Step Functions, EventBridge and its schedules, Kinesis, IAM, KMS, Secrets Manager, Parameter Store, CloudWatch and its logs. And custom resources. |
| **Not made, though the service is here** | ECS, ECR and SES. Use the `aws` command for those. |
| **Refused** | A type whose name is one letter off. It tells you which you probably meant. |

To be strict, and refuse any template with something that can't be made: `doze-aws --cfn-unsupported fail`. `--cfn-skip AWS::Cognito::UserPool` makes an exception, and `--cfn-fail` is strict about one type only.

## SAM

```yaml
# template.yaml
AWSTemplateFormatVersion: "2010-09-09"
Transform: AWS::Serverless-2016-10-31
Resources:
  Product:
    Type: AWS::Serverless::Function
    Properties:
      Runtime: python3.13
      Handler: product.main
      CodeUri: src/
      Events:
        Get:
          Type: Api
          Properties: { Path: "/products/{id}", Method: get }
```

```sh
$ sam deploy -t template.yaml --stack-name products \
    --resolve-s3 --capabilities CAPABILITY_IAM
$ aws apigateway get-rest-apis \
    --query 'items[].[id,name]' --output text
numj3uq7us	products
$ curl http://127.0.0.1:4566/_aws/execute-api/numj3uq7us\
/Prod/products/oat-milk
{"product": "oat-milk", "price": 120}
```

Many SAM templates print an address that ends in `amazonaws.com`, because the template spells it out. That one leads to AWS, where your API isn't. Use the one above.

`Function`, `Api`, `SimpleTable`, `LayerVersion` and `StateMachine` work.

> `HttpApi` doesn't work in the current release, nor does any template that makes an `AWS::ApiGatewayV2::Api`. The deployment fails with `The request must contain the parameter ApiId`, and the stack is left half removed. Use `Api` for now, or make the HTTP API [with the `aws` command](/docs/aws/functions/#apis).

## The CDK

```js
import { App, Stack } from "aws-cdk-lib";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";

const stack = new Stack(new App(), "ShopStack", {
  env: { account: "000000000000", region: "us-east-1" },
});
const pickLists = new Queue(stack, "PickLists");
const ship = new Function(stack, "Ship", {
  runtime: Runtime.PYTHON_3_13,
  handler: "app.main",
  code: Code.fromAsset("functions/ship"),
});
ship.addEventSource(new SqsEventSource(pickLists));
```

Prepare the "account" once, as on AWS, then deploy:

```sh
$ eval "$(doze-aws env)"
$ npx cdk bootstrap aws://000000000000/us-east-1
$ npx cdk deploy --require-approval never
 ✅  ShopStack
```

It's the ordinary `cdk` command. After `doze reset aws` or `doze-aws data reset`, bootstrap again.

If your `env` names your real account, let it come from the outside: `account: process.env.CDK_DEFAULT_ACCOUNT` is all zeros here.

## Names

CloudFormation makes up a name for what you left without one, such as `shop-PickLists-1WZSPPZYLKRF`. Your program learns it from the outputs. `doze-aws --cfn-logical-names` uses the plain name from the template instead, which is easier to look at. Don't rely on it, since AWS won't do it.

## Good to know

- **Change sets, drift, imports, exports between stacks, nested stacks, rollback** and wait conditions work.
- **Macros of your own** are refused. `AWS::LanguageExtensions` and `AWS::Include` are applied.
- **StackSets, hooks and the extension registry** aren't there.
- **`doze` is a stack too.** What you declare in `doze.hcl` is kept as a stack of that name. Change the file, not the stack.

[CloudFormation](/cloud/aws/cloudformation/) has every operation. For Terraform, see [Connect a client](/docs/aws/connect/#terraform).
