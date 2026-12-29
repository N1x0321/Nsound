contar() { echo $#; }
x="uno dos   tres"
contar $x
contar "$x"
