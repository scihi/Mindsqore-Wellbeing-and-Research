import sys

with open('e2e_study.cjs', 'r', encoding='utf-8') as f:
    text = f.read()

lines = text.split('\n')
stack = []
for i, line in enumerate(lines):
    for char in line:
        if char == '{':
            stack.append(('{', i+1))
        elif char == '}':
            if stack and stack[-1][0] == '{':
                stack.pop()
            else:
                print(f"Extra closing brace at line {i+1}")

if stack:
    print("Unclosed braces:")
    for b in stack:
        print(f"  {b[0]} at line {b[1]}")
