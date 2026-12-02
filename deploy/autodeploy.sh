#!/usr/bin/env bash
# Avtomatik deploy (CD): har daqiqada GitHub'dagi main tekshiriladi. Yangi commit bo'lsa — shu serverda
# Docker image build qilinadi va deploy.sh bilan ikki nusxa navbat bilan yangilanadi (sayt to'xtamaydi).
# Build yoki ishga tushish muvaffaqiyatsiz bo'lsa, sayt eski versiyada qoladi va bu commit qayta urinilmaydi
# (keyingi push yana urinadi). Loglar: journalctl -u itxiva-autodeploy -n 100
set -euo pipefail
exec 9>/tmp/itxiva-autodeploy.lock
flock -n 9 || exit 0

REPO="https://github.com/abbossth/itxiva.git"
DIR=/opt/itxiva
SRC="$DIR/src"

remote="$(git ls-remote "$REPO" refs/heads/main | cut -f1)"
[[ "$remote" =~ ^[0-9a-f]{40}$ ]] || { echo "main topilmadi"; exit 1; }
[ "$remote" = "$(cat "$DIR/current" 2>/dev/null || true)" ] && exit 0
[ "$remote" = "$(cat "$DIR/failed" 2>/dev/null || true)" ] && exit 0

# Yangi commit darhol build qilinadi (o'yin ketayotgan bo'lsa ham kutilmaydi — egasining qarori, 2026-12-02).
# O'yin qotmasligi uchun build past ustuvorlikda: alohida BuildKit konteynerida cpu-shares=128 (ilovalar 1024) —
# server band bo'lsa build faqat bo'sh quvvatni oladi, bo'sh paytda esa to'liq tezlikda ishlaydi.
# WAIT_FOR_GAMES=1 bo'lsa — eski xulq: jonli o'yin tugaguncha (ko'pi bilan 45 daqiqa) kutadi.
if [ "${WAIT_FOR_GAMES:-0}" = "1" ]; then
  live_now() {
    local n=0 x
    for port in 3000 3001; do
      x="$(curl -fsS --max-time 3 "http://127.0.0.1:$port/api/live/health" 2>/dev/null | sed -n 's/.*"liveNow":\([0-9]*\).*/\1/p' || true)"
      [ -n "$x" ] && n=$((n + x))
    done
    echo "$n"
  }
  PENDING="$DIR/pending"
  [ -f "$PENDING" ] || echo "$remote $(date +%s)" > "$PENDING"
  since="$(cut -d' ' -f2 "$PENDING" 2>/dev/null || echo 0)"
  games="$(live_now)"
  if [ "${games:-0}" -gt 0 ] && [ $(( $(date +%s) - since )) -lt 2700 ]; then
    echo "Jonli o'yin ketyapti ($games ta) — deploy keyinroq: $remote"
    exit 0
  fi
fi
rm -f "$DIR/pending"

echo "Yangi commit: $remote"
[ -d "$SRC/.git" ] || git clone -q --filter=blob:none "$REPO" "$SRC"
git -C "$SRC" fetch -q origin main
git -C "$SRC" checkout -qf "$remote"
git -C "$SRC" clean -qfdx

# app.env'dagi qiymat (qo'shtirnoqlar olib tashlanadi)
pub() { grep -E "^$1=" /etc/itxiva/app.env | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" || true; }
mkdir -p "$DIR/logs"
LOG="$DIR/logs/build-${remote:0:7}.log"
# Past ustuvorlikli builder (bir marta yaratiladi). Yaratib bo'lmasa — oddiy docker build
BUILDER=itxiva-lowcpu
if ! docker buildx inspect "$BUILDER" >/dev/null 2>&1; then
  docker buildx create --name "$BUILDER" --driver docker-container --driver-opt cpu-shares=128 >/dev/null 2>&1 || true
fi
if docker buildx inspect "$BUILDER" >/dev/null 2>&1; then
  BUILD_CMD=(docker buildx build --builder "$BUILDER" --load)
else
  BUILD_CMD=(docker build)
fi
build() {
  nice -n 10 "${BUILD_CMD[@]}" --progress=plain -t "itxiva:$remote" \
    --build-arg GIT_SHA="$remote" \
    --build-arg NEXT_PUBLIC_APP_URL="$(pub NEXT_PUBLIC_APP_URL)" \
    --build-arg NEXT_PUBLIC_ARENA_WS_URL="$(pub NEXT_PUBLIC_ARENA_WS_URL)" \
    "$SRC" >> "$LOG" 2>&1
}
# Tarmoq xatolari (masalan, shrift yuklanmay qolsa) uchun 3 martagacha urinadi; to'liq log: $LOG
ok=""
for attempt in 1 2 3; do
  echo "--- urinish $attempt ($(date -u +%FT%TZ))" >> "$LOG"
  # Oxirgi urinish — oddiy docker build bilan (past ustuvorlikli builder ishlamay qolsa ham deploy to'xtamasin)
  [ "$attempt" = 3 ] && BUILD_CMD=(docker build)
  if build; then ok=1; break; fi
  sleep 30
done
if [ -z "$ok" ]; then
  echo "$remote" > "$DIR/failed"; echo "BUILD XATO: $remote (log: $LOG)"
  grep -E "rror|Failed" "$LOG" | tail -15
  exit 1
fi
# Eski build loglari (oxirgi 20 tasi qoladi)
ls -1t "$DIR"/logs/build-*.log 2>/dev/null | tail -n +21 | xargs -r rm -f

if "$DIR/deploy.sh" "$remote"; then
  rm -f "$DIR/failed"
  # Deploy skriptlarining o'zi ham repo'dagi versiyaga yangilanadi (keyingi ishga tushishda kuchga kiradi)
  for f in autodeploy.sh deploy.sh rollback.sh; do
    if [ -f "$SRC/deploy/$f" ] && ! cmp -s "$SRC/deploy/$f" "$DIR/$f"; then
      install -m 755 "$SRC/deploy/$f" "$DIR/$f.new" && mv -f "$DIR/$f.new" "$DIR/$f"
    fi
  done
else
  echo "$remote" > "$DIR/failed"; exit 1
fi
# Build keshi diskni to'ldirmasin (3 kundan eskisi tozalanadi)
docker builder prune -f --filter until=72h >/dev/null 2>&1 || true
docker buildx prune --builder "$BUILDER" -f --filter until=72h >/dev/null 2>&1 || true
