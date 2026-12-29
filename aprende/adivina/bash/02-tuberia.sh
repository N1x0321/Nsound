n=0
printf 'a\nb\nc\n' | while read -r letra; do
  n=$((n + 1))
done
echo "$n"
