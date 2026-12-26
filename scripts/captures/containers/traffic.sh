#!/bin/bash
# Somebody shopping: a few requests a second to the shop's website, until stopped. traffic.sh <http://host:port> [seconds]
WEB=$1; END=$((SECONDS + ${2:-3600}))
goods=(oat-milk sourdough tomatoes basil chickpeas lemons olive-oil spinach red-lentils coffee apples dark-chocolate)
n=0
while [ $SECONDS -lt $END ]; do
  a=${goods[$((RANDOM % 12))]}; b=${goods[$((RANDOM % 12))]}
  curl -s -o /dev/null "$WEB/api/products"; sleep 0.$((RANDOM % 5 + 2))
  curl -s -o /dev/null "$WEB/api/products/$a"; sleep 0.$((RANDOM % 4 + 1))
  curl -s -o /dev/null "$WEB/api/products/$b"; sleep 0.$((RANDOM % 6 + 2))
  n=$((n + 1))
  [ $((n % 4)) = 0 ] && curl -s -o /dev/null -X POST -d "{\"$a\":$((RANDOM % 3 + 1)),\"$b\":1}" "$WEB/api/orders"
  [ $((n % 11)) = 0 ] && curl -s -o /dev/null "$WEB/api/products/kumquats"
done
