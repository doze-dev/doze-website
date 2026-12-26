---
title: Permissions
lead: Will this work in production, or will AWS say AccessDenied? doze-cloud can tell you, for some of your calls from the start and for all of them with a little set-up.
---

On AWS every call is checked: may this caller do this, to that? Forgetting a permission is the most common reason that something works on a laptop and fails after the deployment.

doze-cloud has the same machinery, IAM with all its operations. But how much of it you notice depends on two things: which key your program uses, and how strict you've asked it to be.

## Which calls are checked

> With the `test` key, nothing is ever missing. It's the account's owner, who may do everything, and so is any other key you made up.

| The call comes from | Checked? |
|---|---|
| A program with `test`, or any key you invented | **No.** It's the owner, `arn:aws:iam::000000000000:root` |
| A program with a key that IAM gave you, such as `AKIA…` | Yes, against that user's policies |
| Code in a Lambda function, a workflow, or an ECS task with a role | Yes, against its role |
| Somebody without any key, such as a browser opening a file | Yes, against the bucket's policy |
| A topic or a rule that delivers to a queue or a function | Yes, against the queue's or the function's policy |
| A bucket that notifies a queue | No, though AWS does |
| The console | No. It's the owner. |

So without doing anything, you're told about your functions and your deliveries, and not about your own programs.

## What happens to a call that isn't allowed

There are three ways to run it:

| Mode | A missing permission |
|---|---|
| `soft`, the normal one | Is written in the log, and the call goes through |
| `enforce` | Is refused, with AWS's words |
| `off` | Isn't looked at |

`soft` is meant for every day. Work goes on, and the list of what's missing grows by itself. The line in the log is what AWS would answer:

```text
iam soft mode: this request would be refused:
User: arn:aws:iam::000000000000:user/storefront is not authorized
to perform: s3:PutObject on resource: arn:aws:s3:::receipts/note.txt
because no identity-based policy allows the s3:PutObject action
```

You'll find it in `doze logs aws`, on the console's **Live** page beside the call, and gathered under **Access**.

Under `enforce`, your program gets it:

```sh
$ doze-cloud aws --iam enforce
$ aws s3 cp note.txt s3://receipts/note.txt
upload failed: ./note.txt to s3://receipts/note.txt An error occurred
(AccessDenied) when calling the PutObject operation: User: arn:aws:…
```

In a project, the mode goes in the block:

```hcl
module aws "aws" {
  iam = "enforce"

  bucket "receipts" {}
}
```

By hand it's the option `--iam`, as above.

## Check your own program

Give it a user of its own, with the policy it will have in production:

1. Write the policy, `storefront.json`:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:GetObject"],
         "Resource": "arn:aws:s3:::receipts/*"
       }
     ]
   }
   ```

2. Make the user and a key:

   ```sh
   $ aws iam create-user --user-name storefront
   $ aws iam put-user-policy --user-name storefront \
       --policy-name shop --policy-document file://storefront.json
   $ aws iam create-access-key --user-name storefront \
       --query 'AccessKey.[AccessKeyId,SecretAccessKey]' \
       --output text
   AKIA7WE4NPYFQBN4245U	2pLhl4Y69D3KyC7i…
   ```

3. Start your program with that key in `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, use it, and look at **Access**.

In production, programs mostly have a role and not a user. To try a role, ask for its keys with `aws sts assume-role` and give the program all three values, the session token too.

To ask about one action without doing it:

```sh
$ aws iam simulate-principal-policy --policy-source-arn \
    arn:aws:iam::000000000000:user/storefront \
    --action-names s3:PutObject s3:GetObject \
    --resource-arns 'arn:aws:s3:::receipts/*' \
    --query 'EvaluationResults[].[EvalActionName,EvalDecision]'
```

## Let it write the policy

doze-cloud remembers which calls each caller made. From that it can write the smallest policy that allows them. That also works for the `test` key, so you needn't make a user first:

1. Forget what's been recorded:

   ```sh
   $ curl 'http://127.0.0.1:4566/_doze/iam/DozeAccessLog?Reset=true'
   ```

2. Use your program, all of it, including what goes wrong.
3. Ask for the policy:

   ```sh
   $ curl -s -G http://127.0.0.1:4566/_doze/iam/DozeGeneratePolicy \
       -d Principal=arn:aws:iam::000000000000:root \
       -d ScopeToResources=true
   ```

   ```json
   {
     "PolicyDocument": {
       "Version": "2012-10-17",
       "Statement": [
         {
           "Effect": "Allow",
           "Action": ["s3:PutObject"],
           "Resource": "arn:aws:s3:::receipts/2026/n.txt"
         }
       ]
     },
     "StatementCount": 1,
     "UnresolvedResources": 0
   }
   ```

The console does the same under **Access**, for any caller in its list. Read it before you use it. It names the very files your program touched, and you'll want `receipts/*`. It only knows what happened: a path your program didn't take isn't in it. And if two programs share the `test` key, it has the calls of both.

`DozeAccessLog` without `Reset` shows the record itself, with the reason for each decision.

## Between services

The permission people forget most isn't their program's. For a topic to reach a queue, the **queue** needs a policy that lets the topic in. For a rule, a schedule or an API to start a function, it needs `aws lambda add-permission`.

In `soft`, those deliveries arrive, and the log says they'd have been refused:

```text
iam soft mode: SNS delivery would be refused: the queue's policy
does not let arn:aws:sns:us-east-1:000000000000:orders-placed
send to it
```

This is a policy that lets one topic into one queue:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "sns.amazonaws.com" },
      "Action": "sqs:SendMessage",
      "Resource": "arn:aws:sqs:us-east-1:000000000000:pick-lists",
      "Condition": {
        "ArnEquals": {
          "aws:SourceArn":
            "arn:aws:sns:us-east-1:000000000000:orders-placed"
        }
      }
    }
  ]
}
```

The CDK and SAM write such policies for you, and so does the block in `doze.hcl` for what it connects: a topic to its queue, a queue to its function. Plain CloudFormation and Terraform don't. What you test in `doze.hcl` with `enforce` therefore still needs its policies on AWS.

## Are the keys themselves checked?

Not normally. Any key is accepted, whatever its secret. If other people can reach your doze-cloud, or your code signs its own requests and you want to know it does so correctly, ask for it:

```sh
$ doze-cloud aws --auth verify --access-key shop --secret-key s3cret
```

Then an unknown key gets `InvalidClientTokenId`, a wrong secret `SignatureDoesNotMatch`. Keys that IAM gave you work too. The addresses under `/_doze/` need the secret in a header, `X-Doze-Key`.

## KMS

Keys in KMS are real: they encrypt, sign and rotate, and a key's policy counts like any other. Keys kept in special hardware or outside AWS aren't there.

## What it can't tell you

- Limits set for a whole organisation aren't there, since the account isn't in one.
- A call that's [accepted and not active](/docs/aws/overview/#how-close-it-is-to-aws) isn't checked in any mode.
- Your real account may have other policies than your test one.

So this finds most missing permissions early, and a try on AWS finds the rest.
