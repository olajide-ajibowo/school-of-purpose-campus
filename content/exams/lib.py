# Helpers for writing question sets compactly. Correct option is written first; the campus shuffles options.
import json, random
def S(lesson, prompt, correct, *wrong): return {"lesson": lesson, "type": "single", "prompt": prompt, "options": [correct, *wrong], "correct": ["0"], "marks": 1}
def M(lesson, prompt, rights, wrongs): return {"lesson": lesson, "type": "multi", "prompt": prompt, "options": [*rights, *wrongs], "correct": [str(i) for i in range(len(rights))], "marks": 2}
def TF(lesson, prompt, true): return {"lesson": lesson, "type": "truefalse", "prompt": prompt, "options": ["True", "False"], "correct": ["0" if true else "1"], "marks": 1}
def SH(lesson, prompt, *accepted): return {"lesson": lesson, "type": "short", "prompt": prompt, "options": [], "correct": list(accepted), "marks": 1}
def E(lesson, prompt, marks=15): return {"lesson": lesson, "type": "essay", "prompt": prompt, "options": [], "correct": [], "marks": marks}
def save(code, classwork, assignment):
    json.dump({"code": code, "classwork": classwork, "assignment": assignment}, open(f"/home/claude/review/qs/{code}.json", "w"), indent=1)
    print(code, "classwork", len(classwork), "assignment", len(assignment))
