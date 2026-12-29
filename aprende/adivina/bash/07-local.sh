x=1
f() { x=2; }
g() { local x=3; }
f
g
echo "$x"
