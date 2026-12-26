import type { Guide } from "./index";
export const kafka: Guide = {
  href: "/broker/", product: "doze-broker", ground: "yellow", source: "https://github.com/doze-dev/doze-broker",
  does: "A Kafka-compatible broker for your project, with a schema registry and a console in the browser.",
  version: "Which Kafka it behaves as: 1 is 1.1, 2 is 2.8, 3 is 3.9 and 4 is 4.4. The newer consumer, share and streams groups need 4.",
  added: `module kafka "events" {
  version = 4
  port    = 9092
}`,
  what: "Any Kafka client connects to it unchanged. You say which topics your project needs, and they are there before your code starts.",
  has: [
    ["The broker", "Topics, partitions, consumer groups, transactions, compaction and retention.", "topic"],
    ["A schema registry", "Avro, Protobuf and JSON Schema, for the serializers you already use.", "schemas"],
    ["A console", "Read and send messages, follow groups and their lag, watch every request.", "console"],
    ["The Lab", "Slow it down, make it fail or drop a connection, and see what your code does.", "lab"],
  ],
  example: `module kafka "events" {
  version            = 4
  auto_create_topics = false
  retention          = "7d"

  topic "orders" {
    partitions = 3
  }

  topic "stock" {
    config = { "cleanup.policy" = "compact" }
  }
}`,
  use: `app "orders" {
  run = "go run ./orders"
  env = { KAFKA_BROKERS = module.events.address }
}`,
  outputs: [
    ["address", "The broker’s host and port, such as events.shop.doze:9092. This is what a client wants as its bootstrap server."],
    ["host", "The host alone."], ["port", "The port alone."],
    ["env", "KAFKA_BROKERS, ready to hand over whole: env = env_of(module.events)."],
    ["name", "The name you gave the block."],
  ],
  start: [
    ["A missing topic is made", "With the partitions and settings you wrote."],
    ["Partitions only go up", "Raise the number and they are added. Kafka can’t take them away, so a smaller number changes nothing."],
    ["Settings are put right", "One that was changed by hand goes back to what the file says. Those you don’t name are left alone."],
    ["Nothing is removed", "Take a topic out of the file and it stays, with its messages."],
  ],
  limits: [
    ["One broker", "A topic may ask for any replication factor, and gets one copy."],
    ["1,000 partitions a topic", "And messages of about 1 MB unless you raise max.message.bytes for the topic."],
    ["Sign-in and TLS", "Not settable from doze.hcl. doze-broker on its own has both."],
    ["Messages are kept for ever", "Unless you set retention or retention_bytes."],
    ["Mac with Apple silicon, and Linux", "There is no Intel Mac file."],
  ],
  args: {
    retention: "How long messages are kept: 168h, 90m or 7d. For ever when left out.",
    retention_bytes: "Keep at most this many bytes in each partition, oldest first to go. 0 is no limit.",
    auto_create_topics: "Make a topic the first time somebody uses its name. Turn it off to catch a misspelt one.",
    default_partitions: "Partitions of a topic made that way, 1 to 1000.",
    "topic.partitions": "1 to 1000. Raising it adds partitions; it can’t be lowered.",
    "topic.config": "Kafka’s own topic settings by their own names. A misspelt one is refused, with the likely name.",
  },
  groups: [
    { name: "Blocks", parts: [
      { id: "topic", label: "topic", block: true, title: "topic", lead: "A topic that’s there before your code runs, and stays as you wrote it.",
        example: `module kafka "events" {
  version = 4

  topic "orders" {
    partitions = 3
    config = {
      "retention.ms"      = 604800000
      "max.message.bytes" = 2097152
    }
  }
}`,
        sections: [
          { h: "Keep only the newest of each key", say: "For a topic that holds the present state of things, such as stock, compaction keeps the last message for each key.", code: `topic "stock" {
  config = { "cleanup.policy" = "compact" }
}` },
          { h: "Look inside it", say: "The console reads any partition from any point, decodes what a schema describes, and sends a message for you.", pic: { src: "kafka-messages", alt: "Messages of the orders topic, newest first, with their keys and values" } },
          { h: "Names", say: "1 to 249 letters, digits, dots, dashes and underscores." },
        ] },
    ] },
    { name: "Using it", parts: [
      { id: "connect", label: "Connect your code", title: "Connect your code", lead: "Nothing changes but the address. Read it from the variable your block sets.",
        sections: [
          { h: "Hand over the address", code: `app "orders" {
  run = "node orders.js"
  env = { KAFKA_BROKERS = module.events.address }
}` },
          { h: "JavaScript", code: `import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "orders",
  brokers: [process.env.KAFKA_BROKERS],
});` },
          { h: "Go", code: `client, err := kgo.NewClient(
	kgo.SeedBrokers(os.Getenv("KAFKA_BROKERS")),
	kgo.ConsumerGroup("kitchen"),
	kgo.ConsumeTopics("orders"),
)` },
          { h: "Java", code: `Properties p = new Properties();
p.put("bootstrap.servers", System.getenv("KAFKA_BROKERS"));
p.put("group.id", "kitchen");` },
          { h: "Python", code: `from confluent_kafka import Consumer
import os

consumer = Consumer({
    "bootstrap.servers": os.environ["KAFKA_BROKERS"],
    "group.id": "kitchen",
})` },
          { h: "From the terminal", say: "`doze connect` opens kcat on the broker, when you have kcat.", code: `$ doze connect events
$ kcat -b events.shop.doze:9092 -t orders -C` },
          { h: "From a container", say: "A container in your project uses the same address. That needs doze’s names to be on; with them off, a container can’t reach the broker, and doze warns you." },
        ] },
      { id: "schemas", label: "Schema registry", title: "The schema registry", lead: "It speaks the same API as Confluent’s, so the serializers you use now work as they are.",
        sections: [
          { h: "Where it is", say: "On `registry.` and the broker’s own name.", code: `app "orders" {
  env = {
    KAFKA_BROKERS       = module.events.address
    SCHEMA_REGISTRY_URL = "http://registry.events.shop.doze"
  }
}` },
          { h: "What it takes", points: [["Formats", "Avro, Protobuf and JSON Schema, and schemas that refer to others."], ["Compatibility", "Backward by default. Forward, full and none too, for everything or one subject."], ["Modes", "Read and write, read only, and import."]] },
          { h: "Read and compare", say: "The console lists subjects, shows what changed between two versions, and tries a new schema against the old ones. Messages written with a schema are shown decoded.", pic: { src: "kafka-schema", alt: "A subject in the schema registry, with its versions" } },
        ] },
      { id: "console", label: "Console", title: "The console", lead: "Everything in the broker, in your browser. It comes with the module.",
        sections: [
          { h: "Open it", code: `$ doze open --console events` },
          { h: "What’s there", table: [["Home", "How the broker is, and what needs you."], ["Connect", "A few lines for your client, with the right address in them."], ["Live", "Every request, as it’s made."], ["Tail", "New messages from up to 32 topics in one list."], ["Topics", "Messages, partitions, size on disk, settings, producers and transactions."], ["Groups", "Who’s in each, how far behind, and what happened to it. Move a group’s offsets here."], ["Schemas", "Subjects, versions, and what changed between them."], ["Access", "Users, permissions and quotas."], ["Lab", "Practise for bad days."], ["Data", "What takes the disk, and a way to give it back."]], pic: { src: "kafka-home", alt: "The console’s home page for the shop’s broker" } },
          { h: "In the doze app", say: "The app shows topics and groups too, with a form to send a message and one to make a topic." },
        ] },
      { id: "lab", label: "Lab", title: "The Lab", lead: "Find out what your code does when the broker is slow, says no, or goes quiet.",
        sections: [
          { h: "Rules", say: "A rule changes how the broker answers. Choose the calls by topic, partition, client or group, and how many of them.", table: [["Slow", "Answers after a delay, from 1 ms to a minute."], ["Fail", "Answers with a timeout, a leader that moved, or a topic it doesn’t know."]], pic: { src: "kafka-lab", alt: "The Lab, with its ready-made rehearsals" } },
          { h: "One-off events", table: [["Drop connections", "Once, or for a few minutes."], ["Expire a member", "As if it had gone silent."], ["Force a rebalance", "The group shares out its partitions again."], ["Compact now", "Without waiting for the cleaner."]] },
          { h: "Always safe", say: "Every rule ends by itself, within the hour at most. **Stop all** ends them at once, and so does a restart. A rule never changes a message on disk." },
        ] },
    ] },
  ],
};
