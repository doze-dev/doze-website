import type { Guide } from "./index";
export const aws: Guide = {
  href: "/cloud/", product: "doze-cloud", ground: "blue", source: "https://github.com/doze-dev/doze-cloud",
  does: "The AWS APIs on your laptop, behind one address, with no account.",
  added: `module aws "local" {
  port = 4566
}`,
  what: "The AWS SDKs, the aws command and your templates talk to it as they talk to AWS. You say which buckets, queues, tables and functions your project needs, and they are there before your code starts.",
  has: [
    ["25 AWS APIs", "Storage, queues, events, functions, workflows, email, keys and more. Those you don’t write a block for work too.", "services"],
    ["Blocks for the common ones", "Buckets, queues, topics, tables, functions, rules, workflows, secrets, parameters and keys.", "bucket"],
    ["A console", "Look inside all of it, and watch each call arrive.", "console"],
    ["Sent mail you can read", "Every email your code sends is kept here, for you and for your tests.", "email"],
    ["Permissions, read as AWS reads them", "See what would be refused before you deploy.", "permissions"],
    ["The Lab", "Make a service slow or have it refuse, and see what your code does.", "lab"],
  ],
  example: `module aws "cloud" {
  region = "eu-west-1"

  bucket "receipts" {
    versioning = true
  }

  queue "emails" {
    dlq          = "auto"
    max_receives = 5
  }

  topic "orders" {
    subscribe { queue = "emails" }
  }

  table "carts" {
    key = "customer:S item:S"
    ttl = "expires_at"
  }

  function "make-receipt" {
    runtime = "nodejs22.x"
    handler = "index.handler"
    code    = "./functions/make-receipt"
    trigger { queue = "emails" }
  }
}`,
  use: `app "orders" {
  run = "go run ./orders"
  env = env_of(module.cloud)
}`,
  outputs: [
    ["url", "Where the APIs answer, such as http://cloud.shop.doze:4566. The SDKs read it from AWS_ENDPOINT_URL."],
    ["region", "The Region you chose, for a client that wants it by itself."],
    ["env", "All a client needs, together: AWS_ENDPOINT_URL, a pair of keys, and the Region when it isn’t us-east-1. Hand it over with env = env_of(module.cloud)."],
    ["address", "The host and port, without http://."], ["host", "The host alone."], ["port", "The port alone."],
    ["name", "The name you gave the block."],
  ],
  start: [
    ["What’s missing is made", "Everything you declare is kept as one CloudFormation stack, called doze, so you can see it there."],
    ["What changed is changed", "Only that. A file you didn’t touch changes nothing."],
    ["All or nothing", "If one thing can’t be made, the change is undone and doze says which one, and why."],
    ["Nothing is removed", "Take a block out of the file and the bucket or table stays, with what’s in it."],
  ],
  limits: [
    ["One account", "000000000000. Every Region works, and each keeps its own things."],
    ["Email, texts and push go nowhere", "They are accepted and kept. Email can also go to addresses you allow; see Email."],
    ["Some operations aren’t built", "They say so plainly. The AWS coverage page lists every one."],
    ["What runs your functions", "Python, Node and Ruby functions use the one on your laptop. Functions made as images run in a container."],
    ["Strict permissions", "Not settable from doze.hcl yet. The module warns and lets the call through."],
    ["Logs and numbers", "Logs are kept for a week and metrics for a day."],
    ["Mac with Apple silicon, and Linux", "There is no Intel Mac file."],
  ],
  args: {
    region: "The AWS Region your things live in. Your code has to use the same one; env_of hands it over for you.",
    "bucket.object_lock": "Turn on object lock. Versioning comes with it.",
    "queue.fifo": "Keep messages in order. The name gets .fifo at the end, as AWS asks.",
    "queue.content_dedup": "Drop a message whose body was already sent. FIFO queues only.",
    "queue.dlq": "Where a message goes after too many tries: \"auto\" makes a queue for it, or name another queue of this module.",
    "queue.max_receives": "How many tries it gets first. Needs dlq.",
    "queue.visibility": "Seconds a message is hidden from others while one worker has it.",
    "queue.delay": "Seconds before a new message can be read.",
    "queue.retention": "Seconds a message is kept.",
    "queue.receive_wait": "Seconds a read waits for a message to come.",
    "function.runtime": "Such as nodejs22.x, python3.13 or ruby3.4. provided.al2023 when left out: your own program, called bootstrap.",
    "function.memory": "Memory in MB. Held to for a function in a container only.",
    "secret.binary": "Not accepted yet. Use value.",
    "secret.force": "Has no effect.",
    "parameter.force": "Has no effect.",
    "state_machine.role": "A role’s ARN. One is filled in when you leave it out.",
    "containers.socket": "The engine’s socket. doze’s own engine when left out.",
    "queue.max_size": "The largest message, in bytes.",
  },
  groups: [
    { name: "Blocks", parts: [
      { id: "bucket", label: "bucket", block: true, service: "s3", title: "bucket", lead: "An S3 bucket. The name in quotes is the bucket’s name.",
        example: `module aws "cloud" {
  bucket "receipts" {
    versioning = true
    tags       = { team = "shop" }
  }
}`,
        sections: [
          { h: "Do something when a file arrives", say: "Send the bucket’s events to a queue, a topic or a function of the same module. Give one of the three.", code: `module aws "cloud" {
  queue "print" {}

  bucket "receipts" {
    notify {
      events = ["s3:ObjectCreated:*"]
      suffix = ".pdf"
      queue  = "print"
    }
  }
}` },
          { h: "Use it", say: "With an SDK, ask for path-style addresses when you connect by IP address.", code: `$ aws s3 cp receipt.pdf s3://receipts/2026/
$ aws s3 presign s3://receipts/2026/receipt.pdf` },
        ] },
      { id: "queue", label: "queue", block: true, service: "sqs", title: "queue", lead: "An SQS queue, plain or in order, with somewhere for failed messages to go.",
        example: `module aws "cloud" {
  queue "emails" {
    dlq          = "auto"
    max_receives = 5
    visibility   = 60
  }
}`,
        sections: [
          { h: "Failed messages", say: "`dlq = \"auto\"` makes a second queue and joins the two. After five tries a message moves there, and the console can send it back." },
          { h: "In order, once each", code: `module aws "cloud" {
  queue "orders" {
    fifo          = true
    content_dedup = true
  }
}`, say: "The queue is called `orders.fifo`." },
        ] },
      { id: "topic", label: "topic", block: true, service: "sns", title: "topic", lead: "An SNS topic, and who hears from it.",
        example: `module aws "cloud" {
  queue "kitchen" {}
  queue "accounts" {}

  topic "orders" {
    subscribe { queue = "kitchen" }

    subscribe {
      queue  = "accounts"
      filter = jsonencode({ status = ["paid"] })
      raw    = true
    }
  }
}`,
        sections: [{ h: "Who can listen", table: [["queue", "A queue of this module."], ["lambda", "A function of this module."], ["http", "Any web address, called for real."]], say: "Give one in each `subscribe`. With `filter`, only messages whose attributes match are sent on. With `raw`, the message arrives as it was sent, without SNS’s wrapping." }] },
      { id: "table", label: "table", block: true, service: "dynamodb", title: "table", lead: "A DynamoDB table, with its keys on one line.",
        example: `module aws "cloud" {
  table "orders" {
    key = "customer:S placed_at:N"
    ttl = "expires_at"

    gsi "by_status" {
      key        = "status:S placed_at:N"
      projection = "KEYS_ONLY"
    }
  }
}`,
        sections: [{ h: "How a key is written", say: "The partition key, then the sort key if there is one. Each is a name, a colon and its type.", table: [["S", "Text"], ["N", "A number"], ["B", "Bytes"]] }, { h: "Indexes", say: "`gsi` finds items by another key. `lsi` sorts the same partition differently, so its first key is the table’s own." }] },
      { id: "function", label: "function", block: true, service: "lambda", title: "function", lead: "A Lambda function that runs from a folder of your project. There’s nothing to zip.",
        example: `module aws "cloud" {
  queue "emails" { dlq = "auto" }

  function "send-email" {
    runtime = "nodejs22.x"
    handler = "index.handler"
    code    = "./functions/send-email"
    timeout = 30
    env     = { FROM = "orders@shop.example" }

    trigger {
      queue = "emails"
      batch = 10
    }
  }
}`,
        sections: [
          { h: "What runs it", say: "Node, Python and Ruby functions run as programs with the version on your laptop. A Go or Rust function is a program called `bootstrap` in its folder, with no `runtime`." },
          { h: "It calls the rest", say: "Every function is given the address and keys of this module, so an AWS SDK inside it needs no settings." },
          { h: "When it’s called without waiting", say: "`retries` says how often to try again. `on_success` and `on_failure` send the result on, and `dlq` keeps the event that failed. Each names one queue, topic or function.", code: `on_failure { queue = "look-at-these" }` },
          { h: "Functions made as images", say: "Create those with the aws command, SAM or CloudFormation. They run on doze’s container engine." },
        ] },
      { id: "rule", label: "rule", block: true, service: "eventbridge", title: "rule", lead: "An EventBridge rule: when this happens, or at this time, tell these.",
        example: `module aws "cloud" {
  queue "emails" {}

  rule "order-placed" {
    pattern = jsonencode({ source = ["shop.checkout"] })
    targets = ["queue:emails"]
  }
}`,
        sections: [{ h: "On a schedule", say: "Give a `schedule` in place of a pattern. Schedules are on the default bus.", code: `rule "nightly" {
  schedule = "cron(0 2 * * ? *)"
  targets  = ["lambda:close-the-day"]
}` }, { h: "Targets", say: "Each is a kind and a name from the same module: `queue:emails`, `topic:orders` or `lambda:send-email`." }] },
      { id: "state_machine", label: "state_machine", block: true, service: "step-functions", title: "state_machine", lead: "A Step Functions workflow that calls the functions, queues and topics beside it.",
        example: `module aws "cloud" {
  state_machine "checkout" {
    definition = file("./checkout.asl.json")
  }
}`, sections: [{ h: "Watch it run", say: "The console draws the workflow, with the path each run took and what went through every step.", pic: { src: "aws-step-functions", alt: "A checkout workflow in the console, with the path one run took" } }] },
      { id: "secret", label: "secret", block: true, service: "secrets-manager", title: "secret", lead: "A Secrets Manager secret, for code that reads its passwords from there.",
        example: `variable "stripe_key" {
  default   = env("STRIPE_TEST_KEY", "sk_test_none")
  sensitive = true
}

module aws "cloud" {
  secret "shop/stripe" { value = var.stripe_key }
}`, sections: [{ h: "Keep the real one out of the file", say: "Read it from the environment or a `.env` file, as above. A sensitive variable is never printed." }, { h: "When it’s written", say: "When you change the block. A value your code rotated stays until then." }] },
      { id: "parameter", label: "parameter", block: true, service: "ssm", title: "parameter", lead: "A Parameter Store value. The name in quotes is its whole path.",
        example: `module aws "cloud" {
  parameter "/shop/currency" { value = "EUR" }

  parameter "/shop/delivery/days" {
    type  = "StringList"
    value = "mon,wed,fri"
  }
}`, sections: [{ h: "Encrypted ones", say: "`SecureString` can’t be declared here, as on CloudFormation. Use a `secret`, or put it there with the aws command." }] },
      { id: "key", label: "key", block: true, service: "kms", title: "key", lead: "A KMS key that really encrypts and signs.",
        example: `module aws "cloud" {
  key "receipts" {
    description = "Signs receipts"
    spec        = "ECC_NIST_P256"
    usage       = "SIGN_VERIFY"
  }
}` },
      { id: "ses", label: "ses", block: true, service: "ses", title: "ses", lead: "How email behaves. Without this block every email is accepted, kept and shown to you.",
        example: `module aws "cloud" {
  ses {
    relay {
      host          = "smtp.example.com"
      username      = "shop"
      password_file = "secrets/smtp-password"
      allow         = ["me+*@example.com"]
    }
  }
}`, sections: [{ h: "Send yourself a real copy", say: "`relay` passes a copy on through your own mail server, only to the addresses in `allow`. With none there, nobody gets one. The password stays in its own file; keep that file out of git." }, { h: "Act like a new account", say: "`sandbox = true` allows verified recipients only, and 200 emails a day, as a new AWS account does." }] },
      { id: "containers", label: "containers", block: true, service: "ecs", title: "containers", lead: "Which container engine runs ECS tasks and functions made as images. Most projects never need this.",
        example: `module aws "cloud" {
  containers {
    socket = "~/.colima/default/docker.sock"
  }
}`, sections: [{ h: "Without it", say: "doze’s own engine runs them, and they can reach the rest of your project by name." }] },
    ] },
    { name: "Using it", parts: [
      { id: "connect", label: "Connect your code", title: "Connect your code", lead: "Your code stays as it is. The AWS SDKs read the address from a variable.",
        sections: [
          { h: "Hand it over", say: "`env_of` gives a block everything a client needs. Add your own variables beside it with `merge`.", code: `app "orders" {
  run = "node orders.js"
  env = merge(env_of(module.cloud), {
    BUCKET = "receipts"
  })
}` },
          { h: "JavaScript", code: `import { S3Client } from "@aws-sdk/client-s3";

const s3 = new S3Client({ forcePathStyle: true });` },
          { h: "Python", code: `import boto3

sqs = boto3.client("sqs")` },
          { h: "Go", code: `cfg, err := config.LoadDefaultConfig(ctx)
db := dynamodb.NewFromConfig(cfg)` },
          { h: "Java", code: `S3Client s3 = S3Client.builder()
    .forcePathStyle(true)
    .build();` },
          { h: "The aws command", say: "`doze connect` opens it, already pointed here.", code: `$ doze connect cloud
$ eval "$(doze env cloud)"
$ aws s3 ls` },
          { h: "Terraform and the CDK", say: "Both read `AWS_ENDPOINT_URL` in recent versions, so run them after the `eval` above." },
          { h: "Turn it off in production", say: "There’s nothing to turn off. Without `AWS_ENDPOINT_URL` the same code talks to AWS." },
        ] },
      { id: "services", label: "Every service", title: "Every service", lead: "All of these answer at the same address, whether or not you wrote a block for them." },
      { id: "email", label: "Email", title: "Read what your app sent", lead: "Nothing is delivered. Every message is kept, with what SES would have done with it.",
        sections: [
          { h: "In the console", pic: { src: "aws-ses", alt: "An order confirmation in the console’s mail reader" } },
          { h: "In a test", say: "Ask for the mail over HTTP, with no signing. Filter by `to`, `from`, `subject` or `since`.", code: `$ curl "http://cloud.shop.doze:4566/_doze/ses/messages?to=ann@example.net"
$ curl -X DELETE http://cloud.shop.doze:4566/_doze/ses/messages` },
          { h: "Practise a bounce", say: "Send to AWS’s own practice addresses, and your bounce handling runs.", table: [["success@simulator.amazonses.com", "Delivered."], ["bounce@simulator.amazonses.com", "Bounces for good."], ["complaint@simulator.amazonses.com", "Delivered, then a complaint."]] },
        ] },
      { id: "permissions", label: "Permissions", title: "Permissions", lead: "Policies are read the way AWS reads them, so a missing permission shows up here first.",
        sections: [
          { h: "What happens to a call that isn’t allowed", say: "It goes through, and is marked. The console’s Access page lists every one, says which policy decided, and writes a policy that would allow what your code did." },
          { h: "Who is checked", say: "Functions and tasks run as their own roles, and so does anything using keys that IAM made here. The keys your code gets from `env_of` belong to the account’s owner, who may do anything." },
          { h: "See it", pic: { src: "aws-iam", alt: "The policy that lets the shop take orders" } },
        ] },
      { id: "console", label: "Console", title: "The console", lead: "Everything in your local AWS, in your browser. It comes with the module, and needs no login.",
        sections: [
          { h: "Open it", code: `$ doze open --console cloud` },
          { h: "What’s there", table: [["Home", "What runs, and the settings for your client."], ["Live", "Each call as it’s made: a list, a map or a timeline."], ["Resources", "Everything you have, service by service. Make, change and delete things."], ["Access", "What was refused, or would be, and why."], ["Lab", "Practise for bad days, or send any call by hand."], ["Settings", "How it was started, and what takes the disk."]], pic: { src: "aws-dynamodb", alt: "The orders table in the console, item by item" } },
        ] },
      { id: "lab", label: "Lab", title: "The Lab", lead: "Find out what your code does when AWS is slow, or says no.",
        sections: [
          { h: "Rules", say: "A rule changes how calls are answered. Choose them by service, operation, resource, Region or key, and how many of them.", table: [["Slow", "Answers after a delay, up to a minute."], ["Fail", "Throttled, unavailable, an internal error, access denied, or a code of your own."], ["Drop", "The connection closes with no answer."]] },
          { h: "One-off events", table: [["Rest a service", "The next call has to wake it."], ["Run a schedule now", "Without waiting for its time."], ["Give messages back", "Those a worker is holding can be read again."], ["Expire items now", "In a table with a time to live."], ["A cold start", "The next call to a function starts it afresh."]] },
          { h: "Always safe", say: "Every rule ends by itself. **Stop all** ends them at once, and so does a restart. A failed call never reaches your data." },
        ] },
    ] },
  ],
};
