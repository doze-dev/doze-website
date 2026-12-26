# The pictures of doze-cloud's console

A small grocery shop called Market is put into a throwaway doze-cloud, its applications call it, and the console is
photographed. Never point these at a doze-cloud that holds anything you want to keep.

Needs bun, Google Chrome, ffmpeg (the film only), and `playwright` from this repository's `node_modules`.

```sh
# 1. A server of its own, with an empty data folder. The --advertise flags are only for what the pages print, and the
#    --containers-socket names no engine, so it leaves the containers of this machine alone.
./doze-aws --listen 127.0.0.1:24566 --console 127.0.0.1:24567 --data-dir ./capture-data --account 123456789012 \
  --advertise http://127.0.0.1:4566 --advertise-console http://127.0.0.1:4567 \
  --containers-socket "$PWD/no-engine.sock" --logs-retention-days 0 --sqs-skip-60s-waits
export SHOWN_AS=127.0.0.1:4566

# 2. The shop: folder of product photos, and a pause in ms after each call (0 is quick; 2000 spreads the dates).
bun seed.ts http://127.0.0.1:24566 <photos folder> 2000

# 3. Its applications at work. Give it half an hour before the pictures: the charts and Live need the time.
bun traffic.ts http://127.0.0.1:24566 7200 &

# 4. The pictures, all of them or those named.
bun shoot.ts http://127.0.0.1:24566 http://127.0.0.1:24567 <out folder> [aws-sqs,aws-s3]

# 5. The Lab again with a busier shop, so its rules have touched something (stop the traffic of step 3 first).
bun traffic.ts http://127.0.0.1:24566 120 5 &
bun shoot.ts http://127.0.0.1:24566 http://127.0.0.1:24567 <out folder> aws-lab

# 6. The films of Live's map. They bring their own traffic: stop the other, and wait five minutes after step 5.
bun film.ts http://127.0.0.1:24566 http://127.0.0.1:24567 <out folder>
```

`shop.ts` holds the products, people and orders; `services/<service>.ts` what one service is given and its pictures;
`spaces.ts` the pictures of Home, Live and the Lab.
