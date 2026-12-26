---
title: Schemas
lead: A schema registry runs beside the broker. It speaks the same API as Confluent's, so the serializers you use now work as they are.
---

A schema says what a message looks like: an order has an id, a customer and a total. A registry keeps the schemas in one place, with their versions, and refuses a change that would break the programs that read.

You don't need one. If your services send plain JSON and you're happy, skip this page.

The registry is in every doze project with a `module kafka`, and in the broker built from source. [The download](/docs/kafka/alone/#two-builds) doesn't have it.

## Where it is

| | Address |
|---|---|
| In a doze project | `http://registry.<block>.<project>.doze`, such as `http://registry.kafka.market.doze` |
| By hand | `http://127.0.0.1:8081` |

Give it to your code next to the broker's address:

```hcl
stack = "market"

module kafka "kafka" {
  version = 4
}

app "orders" {
  run = "./gradlew run"
  env = {
    KAFKA_BROKERS       = module.kafka.address
    SCHEMA_REGISTRY_URL = "http://registry.kafka.market.doze"
  }
}
```

In Java:

```properties
schema.registry.url=http://127.0.0.1:8081
key.serializer=org.apache.kafka.common.serialization.StringSerializer
value.serializer=io.confluent.kafka.serializers.KafkaAvroSerializer
```

## What happens when you send

1. The serializer asks the registry for the number of your schema. If it's new, it's registered, under the topic's name with `-value` behind it: `orders.placed-value`. That's called a **subject**.
2. The message goes to the broker with that number in front of it, in five bytes.
3. The reader sees the number, gets the schema from the registry once, and unpacks the message.

The broker never looks. If a program sends plain JSON to the same topic, nothing stops it.

## Try it with curl

Register a schema for the topic `orders.placed`:

```sh
$ cat order.avsc
{"type": "record", "name": "Order", "fields": [
  {"name": "id", "type": "string"},
  {"name": "total", "type": "double"}
]}

$ jq -Rs '{schema: .}' order.avsc |
    curl -H 'Content-Type: application/json' --data @- \
    http://127.0.0.1:8081/subjects/orders.placed-value/versions
{"id":1}

$ curl http://127.0.0.1:8081/subjects
["orders.placed-value"]
```

The API wants the schema as text inside JSON; `jq` does the packing. Now add a third field to the file, `{"name": "note", "type": "string"}`, and send it again:

```sh
$ jq -Rs '{schema: .}' order.avsc |
    curl -H 'Content-Type: application/json' --data @- \
    http://127.0.0.1:8081/subjects/orders.placed-value/versions
{"error_code":409,"message":"Schema being registered is
incompatible with an earlier schema for subject
\"orders.placed-value\", details: [{errorType:
'READER_FIELD_MISSING_DEFAULT_VALUE', description:'The field
'note' at path '/fields/2' in the new schema has no default
value and is missing in the old schema', …
```

A program with the new schema couldn't read the old messages, because they have no `note`. Give the field a default, and it's accepted.

## Which changes are allowed

| Level | The new schema must be able to |
|---|---|
| `BACKWARD` (the default) | read messages written with the last one |
| `FORWARD` | write messages that the last one can read |
| `FULL` | both |
| `NONE` | anything goes |

`BACKWARD_TRANSITIVE`, `FORWARD_TRANSITIVE` and `FULL_TRANSITIVE` compare with every version, not only the last.

Set one for everything, or for a single subject:

```sh
$ curl -X PUT -H 'Content-Type: application/json' \
    --data '{"compatibility":"FULL"}' \
    http://127.0.0.1:8081/config/orders.placed-value
```

While you're still finding out what a message should look like, `NONE` for that subject saves you from arguing with it.

## In the console

**Schemas** lists the subjects. Open one to see its versions, compare two of them, try a new schema against the old ones, or register it.

On a topic's **Messages** tab, a message with a schema number is shown unpacked, with its subject and version. When you send one from the console, choose the schema and it's packed the same way.

## What it knows

| | |
|---|---|
| Formats | Avro, Protobuf and JSON Schema. A schema that doesn't say is Avro. |
| References | A schema can use others |
| Modes | `READWRITE`, `READONLY`, `READONLY_OVERRIDE`, `IMPORT`, for all or for one subject |
| Contexts | The default one only |

| Address | For |
|---|---|
| `/subjects`, `/subjects/<subject>/versions` | List, register, read, delete |
| `/schemas/ids/<id>`, `/schemas/types` | A schema by its number |
| `/compatibility/subjects/<subject>/versions/<version>` | Try one without registering. `?verbose=true` says why not. |
| `/config`, `/config/<subject>` | The level |
| `/mode`, `/mode/<subject>` | The mode |

Anything else, such as Confluent's `/exporters`, answers 404.

## Good to know

- Schemas are kept with the broker's data, not in a `_schemas` topic. `doze reset kafka`, or `doze-broker data erase --everything`, removes them with the rest.
- You can't write schemas in `doze.hcl`. Let your serializers register them, or run a [task](/docs/guides/migrations-and-seeds/) that does.
- When the broker asks for a login, so does the registry: name and password, checked against the users given at the start. [Sign-in and TLS](/docs/kafka/sign-in-and-tls/).
- By hand, `--schema-registry-addr` moves it and `--schema-registry=false` turns it off.
