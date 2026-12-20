#!/bin/bash
# Stop hook: يمنع إنهاء الدور لو فيه تغييرات بالمشروع ما انعكست بـdocs/memory/STATE.md
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
IN=$(cat)
# تجنّب الحلقة: لو الـhook نفسه هو اللي كمّل الدور مرة، نسمح
echo "$IN" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0
S=docs/memory/STATE.md
[ -f "$S" ] || exit 0
# STATE.md معدّل وما انحفظ بعد = تمام
git status --porcelain -- "$S" | grep -q . && exit 0
LAST=$(git log -1 --format=%H -- "$S")
[ -z "$LAST" ] && exit 0
CH=$( { git diff --name-only "$LAST"..HEAD; git status --porcelain | cut -c4-; } | grep -v '^docs/memory/' | grep -v '^\.claude/' | sort -u | head -8)
[ -z "$CH" ] && exit 0
MSG="فيه تغييرات بعد آخر تحديث لـdocs/memory/STATE.md ($(echo "$CH" | tr '\n' ' ')). حدّث STATE.md (آخر نسخة، آخر ما انعمل، غير المختبر، الأسئلة المعلّقة، ≤١٥ سطر) ثم كمّل."
printf '{"decision":"block","reason":"%s"}\n' "$MSG"
