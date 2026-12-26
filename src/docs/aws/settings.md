---
title: Every setting
lead: All the options of doze-cloud, what each does, and which ones you can set from a doze project.
---

## In a doze project

doze starts doze-cloud for you, and `doze.hcl` is the only place it takes settings from. A `doze-cloud-aws.toml` or variables of your shell don't reach it.

| In the block | Sets |
|---|---|
| `port`, `listen`, `sleep`, `routes` | What doze itself does with the module: [doze.hcl](/docs/reference/doze-hcl/#module) |
| `region` | `region` |
| `iam` | `iam`: `"off"`, `"soft"` or `"enforce"` |
| [`ses`](/registry/doze/aws/ses/) | `ses-sandbox` and the `ses-relay-…` options |
| [`containers`](/registry/doze/aws/containers/) | `containers-socket` |
| `bucket`, `queue` and the other things | What's made at the start |

That's all of it today. **Every other option on this page has its normal value in a project.** The ones you're most likely to miss are `sqs-skip-60s-waits`, `dynamodb-create-ms`, `logs-retention-days` and the variables that shorten waits. If you need one, [run doze-cloud by hand](/docs/aws/alone/) and give your programs that address.

## By hand

Each setting can be written in three places. The first that has it wins:

1. An option: `doze-cloud aws --iam enforce`
2. A variable: `DOZE_CLOUD_AWS_IAM=enforce`. It's the option's name in capitals, with `_` for `-`.
3. The file `doze-cloud-aws.toml`

`doze-cloud aws config print` shows them all, with the value and where it came from. `doze-cloud aws --help` has the same list for the version you built.

### In a file

```toml
# doze-cloud-aws.toml
listen = "127.0.0.1:4566"
data-dir = "./doze-cloud-aws-data"
iam = "enforce"
logs-retention-days = 2
```

doze-cloud reads it from the folder you start it in, or from where `--config` or `DOZE_CLOUD_AWS_CONFIG` says. A path in the file starts from the file's own folder. A name that isn't a setting stops the start:

```text
`colour` is not a setting; `doze-cloud aws config print` lists them
```

## Where it listens

| Setting | Normally | |
|---|---|---|
| `listen` | `127.0.0.1:4566` | Where the APIs are. Port `0` takes any free one. |
| `console` | `on` | The console, one port above. `off`, or `--no-console`, leaves it out. Or an address on this computer. |
| `console-allow-host` | | Another host name the console may be opened at. `*` allows any. |
| `lab` | on | [The Lab](/docs/aws/the-lab/). `--lab=off` takes it away. |
| `services` | all | Which services to run, with commas |
| `region` | `us-east-1` | What `doze-cloud aws env` prints, and the region of requests that don't name one |
| `account` | `000000000000` | The account's number, twelve digits |
| `template` | | A [CloudFormation template](/docs/aws/cloudformation/) to apply at the start |

The names for `services`: `s3`, `sqs`, `sns`, `ses`, `dynamodb`, `lambda`, `ecr`, `ecs`, `apigateway`, `stepfunctions`, `eventbridge`, `scheduler`, `kinesis`, `logs`, `cloudwatch`, `secretsmanager`, `ssm`, `kms`, `iam`, `sts`, `cloudformation`.

## Data

| Setting | Normally | |
|---|---|---|
| `data-dir` | `./doze-cloud-aws-data` | Where everything is kept |
| `data-warn-gb` | `1` | It says so at the start if the data is larger. `0` is never. |
| `full-fsync` | off | On a Mac, survive a power cut too. Writes get slower. |
| `idle-secs` | `300` | How long a service is quiet before it lets go of its memory |
| `logs-retention-days` | `7` | How long log lines are kept, whatever the log group says. `0` keeps them. |
| `logs-max-events` | `100000` | How many lines a log group keeps. `0` is no limit. |
| `cloudwatch-retention-hours` | `24` | How long metrics are kept |

## Who may do what

| Setting | Normally | |
|---|---|---|
| `iam` | `soft` | What happens to a call without permission: `off`, `soft` or `enforce`. See [Permissions](/docs/aws/permissions/). |
| `auth` | `trust` | `verify` checks each request's signature |
| `access-key`, `secret-key` | `test` | The key that `verify` accepts, besides those from IAM |

## Lambda and containers

| Setting | Normally | |
|---|---|---|
| `lambda-idle-secs` | `300` | How long a warm function waits for its next call |
| `lambda-max-processes` | `32` | How many function processes there can be |
| `lambda-quiet` | off | Keeps what functions print out of doze-cloud's log. It's still in CloudWatch Logs. |
| `containers-socket` | found | The container engine for ECS and for functions from an image |

## CloudFormation

| Setting | Normally | |
|---|---|---|
| `cfn-unsupported` | `skip` | `fail` refuses a template with something that can't be made |
| `cfn-skip` | | Types that are skipped even then |
| `cfn-fail` | | Types that are refused even if others are skipped |
| `cfn-logical-names` | off | Names things after their name in the template |

## Be more, or less, like AWS

| Setting | Normally | |
|---|---|---|
| `sqs-skip-60s-waits` | off | Lets you use a deleted queue's name, or purge again, at once |
| `dynamodb-create-ms` | `0` | How long a new table says `CREATING` |
| `dynamodb-update-ms` | `0` | How long a changed one says `UPDATING` |
| `dynamodb-delete-ms` | `0` | How long a deleted one says `DELETING` |

## Mail

| Setting | Normally | |
|---|---|---|
| `ses-sandbox` | off | Behaves like a new account |
| `ses-max-messages` | `1000` | How many sent messages are kept |
| `ses-max-mb` | `50` | And how many megabytes of them |
| `ses-relay-host` | | A mail server for real copies. Without it, there are none. |
| `ses-relay-port` | `587` | Its port |
| `ses-relay-tls` | `starttls` | Or `tls`, or `none` |
| `ses-relay-username` | | The name to sign in with |
| `ses-relay-password-file` | | A file with the password in its first line |
| `ses-relay-allow` | no one | Who may get a real copy. `*` stands for anything. |

[Email](/docs/aws/email/) explains them.

## Calls to the outside

SNS, API destinations and API Gateway can call web addresses, and check their certificates.

| Setting | Normally | |
|---|---|---|
| `ca-file` | | More certificate authorities to trust, for a company's own |
| `insecure-outbound-tls` | off | Doesn't check certificates at all. Only for servers on your own computer. |

## Only as a variable

| Variable | |
|---|---|
| `DOZE_CLOUD_AWS_CONFIG` | Where the settings file is |
| `DOZE_CLOUD_AWS_SES_RELAY_PASSWORD` | The mail server's password |
| `DOZE_LAMBDA_PYTHON`, `_NODE`, `_RUBY`, `_JAVA`, `_DOTNET` | Which program runs the functions of that language |
| `DOZE_LAMBDA_DURABLE_WAIT_SCALE` | Shortens the waits of durable functions: `0.01` makes an hour 36 seconds |
| `DOZE_SFN_WAIT_SCALE` | The same for Step Functions, and for the pauses between its retries |
| `SFN_MOCK_CONFIG` | A file with prepared answers for workflows, in the form AWS's Step Functions Local reads |
| `DOZE_S3_RESTORE_SECONDS` | How long bringing a file back from the archive takes |

`--help` also shows a few options marked "Set by doze". Those are how doze tells doze-cloud its name and engine, and aren't for you.

## Addresses of its own

On the port of the APIs, besides AWS's own:

| Address | What it's for |
|---|---|
| `/_doze/health` | Is it up? Also its version, region and services |
| `/_doze/data`, and `/empty`, `/reset`, `/compact` under it | [The data](/docs/aws/tests/#empty-things-between-tests) |
| `/_doze/sqs/<region>/<queue>/peek` | [Look into a queue](/docs/aws/messaging/#look-without-taking) |
| `/_doze/ses/…` | [Sent mail](/docs/aws/email/#read-it-from-a-program) |
| `/_doze/sns/DozeSmsSandbox?Region=…` | Codes for confirming a phone number |
| `/_doze/scheduler/<region>/<group>/<name>/fire` | [Fire a schedule](/docs/aws/messaging/#dont-wait-until-two-at-night) |
| `/_doze/iam/DozeAccessLog`, `/_doze/iam/DozeGeneratePolicy` | [Who did what, and a policy for it](/docs/aws/permissions/#let-it-write-the-policy) |
| `/_aws/execute-api/<api>/…` | [Your APIs](/docs/aws/functions/#apis) |
| `/_aws/lambda-url/<region>/<id>/` | [A function's address](/docs/aws/functions/#an-address-without-an-api) |
| `/_aws/s3-website/<bucket>/` | [A website from a bucket](/docs/aws/storage/#a-website-from-a-bucket) |
| `/_aws/s3/lifecycle/<region>` | [Apply lifecycle rules now](/docs/aws/storage/#delete-old-files-without-waiting) |
