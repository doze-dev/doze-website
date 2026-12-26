---
title: ECS and ECR
lead: ECS runs your containers the way it does on AWS, from the same task definitions. ECR is a place to push images to, on your own computer.
---

If all you want is a container next to your program, write [a `container` block](/docs/containers/overview/). It's simpler and quicker.

ECS here is for when AWS's way matters: you want to check a task definition before you deploy it, your code starts tasks through the API, or you'd like to see a rolling update happen.

## Run a task

ECS needs a container engine. In a project that's doze's own. By hand, doze-cloud [finds one](/docs/aws/functions/#functions-from-an-image) as it does for functions.

```sh
$ aws ecs create-cluster --cluster-name shop
$ aws ecs register-task-definition --family web \
    --container-definitions '[{
      "name": "web",
      "image": "nginx:1.27",
      "memory": 256,
      "portMappings": [{ "containerPort": 80 }]
    }]'
$ aws ecs run-task --cluster shop --task-definition web
```

The words, if they're new:

```text
 cluster "shop"
 ├── service "web"          keeps 2 tasks running
 │     ├── task             made from task definition web:3
 │     │     └── container  nginx:1.27
 │     └── task
 └── task                   one you started yourself
```

A definition is checked as AWS checks it, and refused in AWS's words. That alone is a reason to try one here: a missing memory limit, two containers with the same name, or a processor size that Fargate doesn't sell show up at once.

`FARGATE` and `EC2` tasks run alike, as containers on your engine. A cluster has no machines in it.

```sh
$ aws ecs list-tasks --cluster shop
$ aws ecs describe-tasks --cluster shop --tasks <id>
$ aws ecs stop-task --cluster shop --task <id>
```

The console has clusters, services, tasks and definitions, with each container's state and logs.

![A task definition in the console](/media/aws-ecs.webp)

### Which port did it get?

A task's ports are published on `127.0.0.1`. In the network mode `bridge`, that's the `hostPort` you gave, or a free one. In `awsvpc` it's always a free one, so that two tasks of a service don't collide. `describe-tasks` shows it under `networkBindings`.

### What the containers get

- **The address and keys** of doze-cloud, in the usual variables. The keys are those of the task's role, if it has one, and are [checked against it](/docs/aws/permissions/). Without a role they're the test keys.
- **Secrets** from Secrets Manager and Parameter Store, read when the task starts. If one can't be read, the task doesn't start, and says which.
- **Your settings** for command, environment, user, memory, processor, health check, order of start and time to stop.

- **Volumes**, with `volumes`, `mountPoints` and `volumesFrom`. A plain one belongs to the task and goes with it. One with `"scope": "shared"`, and an EFS file system, is an ordinary volume here that stays for the next task. A path of the host is that path.

Not there: environment files, which stop the task from starting; FireLens; the address where a task reads about itself; and `execute-command`, which is refused with the `docker exec` line to use in its place.

### Logs

With the `awslogs` driver, each line goes to CloudWatch Logs, as `<prefix>/<container>/<task id>` in the group you name. If the group isn't there the task fails, as on AWS, unless `awslogs-create-group` is `true`. Without `awslogs`, use the engine's own `docker logs` while the container runs.

### When it doesn't start

`describe-tasks` has the reason. With no engine to run on, `run-task` itself answers with a failure called `RESOURCE:ENGINE` and lists where it looked. `CannotPullContainerError` is an image the engine couldn't get. A stopped task can be looked at for an hour.

## Keep tasks running

```sh
$ aws ecs create-service --cluster shop --service-name web \
    --task-definition web --desired-count 2
$ aws ecs update-service --cluster shop --service web \
    --task-definition web:2
```

A task of a service that stops is replaced. If tasks keep stopping soon after their start, the next one waits: ten seconds, then twice as long each time, up to five minutes.

A new definition is rolled out as on AWS. New tasks start next to the old ones, and the old ones stop once the new ones are healthy, within `maximumPercent` and `minimumHealthyPercent`.

Tasks of the same cluster find a service by its name: `http://web:80`. Under `awsvpc`, the containers of one task find each other on `localhost`.

Load balancers, service registries, Service Connect, the circuit breaker that stops a bad deployment, and blue/green deployments are accepted, kept and shown, and nothing acts on them.

## From a task to everything else

| | |
|---|---|
| In a doze project, on a Mac | The names, as everywhere: `aws.market.doze`, `db.market.doze` |
| By hand | `host.docker.internal`. `AWS_ENDPOINT_URL` has it already. |
| By hand, on Linux with Docker | The same, but doze-cloud must listen where containers can reach it: `--listen 0.0.0.0:4566`. Rootless Docker can't be used. |

## When doze-cloud stops

Its tasks stop with it, and their containers are removed. At the next start, services start their tasks again. Tasks you started by themselves don't come back; they're shown as stopped.

If it was killed and couldn't clean up, the next start does. It only touches containers it made.

## ECR

ECR keeps images. On AWS, your deployment pushes an image there and ECS or Lambda takes it from there. Here you can run that whole path, or [skip it](#you-may-not-need-to-push).

```sh
$ aws ecr create-repository --repository-name shop/web \
    --query repository.repositoryUri --output text
localhost:4566/000000000000/us-east-1/shop/web
$ aws ecr get-login-password | docker login \
    --username AWS --password-stdin localhost:4566
$ docker tag web:dev \
    localhost:4566/000000000000/us-east-1/shop/web:dev
$ docker push localhost:4566/000000000000/us-east-1/shop/web:dev
```

Take the address from `repositoryUri`, since it depends on where doze-cloud runs:

| Where | The address |
|---|---|
| By hand | `localhost:4566/000000000000/<region>/<repository>`, over http |
| In a doze project | A name of its own, over http too: `000000000000.dkr.ecr.<region>.aws.market.doze:4566/<repository>` |

A login lasts 12 hours. As on AWS, a repository must exist before you push to it, a tag you made immutable can't be moved, and lifecycle policies remove old images. Those are applied right after a push, too, so you can see what a policy does.

Images aren't scanned, signed or copied to other regions, and nothing is fetched from other registries. Settings for those are kept.

### If the push doesn't get there

On a Mac, Docker and most others run in a Linux machine of their own. It's that machine that pushes, and its `localhost` isn't yours. If `docker push` can't connect or complains about https, the engine needs two things: a name for your Mac, and permission to use plain http with it.

| Engine | A name for the Mac | Where to allow plain http |
|---|---|---|
| Docker Desktop | `host.docker.internal` | Settings, Docker Engine: `insecure-registries` |
| OrbStack | `host.docker.internal` | `orb config docker` |
| Colima | Not documented | `colima start --edit`, under `docker` |
| Podman | `host.containers.internal` | `podman push --tls-verify=false` |

Then push to `host.docker.internal:4566/000000000000/us-east-1/shop/web:dev`. A tool that pushes by itself and not through an engine, such as `crane`, has no such trouble.

In a project, the address has a name already. The engine then only has to be allowed plain http with it, for doze's own with [`doze containers settings insecure`](/docs/reference/settings/#insecure). It's simpler not to push at all:

### You may not need to push

ECS and Lambda here use an image the engine already has under that exact name. So build it under the name in your task definition, and it runs:

```sh
$ docker build -t shop/web:dev .
```

An address of real ECR in a definition works too, `123456789012.dkr.ecr.eu-west-1.amazonaws.com/shop/web:dev`: it's looked up in the engine, then in doze-cloud's ECR, under that account and region. Nobody asks AWS unless both don't have it.

[ECS](/cloud/aws/ecs/) and [ECR](/cloud/aws/ecr/) have every operation.
