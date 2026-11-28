#!/usr/bin/env bash
# Captures the six store screens from the running emulator, for one language.
#   capture.sh <lang> <outdir>
# Needs a booted emulator with the app installed (any build). The sample
# state comes from seed.js.
set -euo pipefail
LANG_CODE=$1
OUT=$2
S=$(cd "$(dirname "$0")" && pwd)
A=~/Android/Sdk/platform-tools/adb
PKG=com.egenesio.sudoku
mkdir -p "$OUT"

fwd() { $A forward tcp:9333 "localabstract:webview_devtools_remote_$($A shell pidof $PKG | tr -d '\r')" >/dev/null; sleep 1; }
js() { node "$S/cdp-eval.mjs" 9333 "$1"; }
shot() { sleep "${2:-1}"; $A exec-out screencap -p > "$OUT/$1.png"; echo "  $1"; }
seed() { js "$(sed -e "s/__LANG__/$LANG_CODE/g" -e "s/__STAGE__/$1/g" "$S/seed.js")" >/dev/null; }
restart() { $A shell am force-stop $PKG; $A shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 5; fwd; }
# centre of an element in screen pixels (status bar offset included)
# $1 is a JS expression for the element
center() { js "(()=>{const r=($1).getBoundingClientRect();return Math.round((r.left+r.width/2)*devicePixelRatio)+' '+Math.round((r.top+r.height/2)*devicePixelRatio+(screen.height-innerHeight)*devicePixelRatio)})()" | tr -d '"'; }

# clean status bar
$A shell wm size reset
$A shell settings put global sysui_demo_allowed 1
$A shell am broadcast -a com.android.systemui.demo -e command enter >/dev/null
$A shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941 >/dev/null
$A shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false >/dev/null
$A shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4 -e mobile show -e level 4 -e datatype none >/dev/null
$A shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false >/dev/null

restart; seed play; restart
shot 01-home 1
js "document.querySelector('#resume').click()" >/dev/null
sleep 1.5
# long-press 7 to lock it (the real gesture)
read X Y < <(center "document.querySelector('#numpad .num[data-d=\\\"7\\\"]')")
$A shell input swipe "$X" "$Y" "$X" "$Y" 700
shot 02-play 1
js "document.querySelector('#numpad .num[data-d=\"7\"]').click()" >/dev/null   # release the lock
js "document.querySelector('#t-hint').click()" >/dev/null
shot 03-hint 1.5
$A shell input keyevent 4; sleep 0.8   # close the sheet
js "location.hash='#/'" >/dev/null; sleep 0.8
js "document.querySelector('.tabbar__item[data-tab=\"stats\"]').click()" >/dev/null; sleep 0.8
js "[...document.querySelectorAll('#screen-stats button')].find(b=>b.dataset.level==='hard'||/^(hard|difficile|difficil|schwer|難しい)$/i.test(b.textContent.trim())).click()" >/dev/null
shot 04-stats 1.2
js "document.querySelector('.tabbar__item[data-tab=\"daily\"]').click()" >/dev/null
shot 05-daily 1.2

# win: a game one cell from solved; place the last number. Android sends a
# late pause/resume after launch that clears the selection, so wait for it,
# then select the cell and type the number in one step.
seed win; restart
sleep 3
js "document.querySelector('#resume').click()" >/dev/null; sleep 2
js "(()=>{document.querySelectorAll('#board .cell')[78].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); document.dispatchEvent(new KeyboardEvent('keydown',{key:'1',code:'Digit1',bubbles:true})); return 1})()" >/dev/null
shot 06-win 4
echo "captured $LANG_CODE → $OUT"
