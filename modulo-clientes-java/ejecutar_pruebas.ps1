# Compila el sistema y ejecuta las pruebas unitarias JUnit (Gym Coopernal)
Remove-Item -Recurse -Force bin, bin-test -ErrorAction SilentlyContinue
javac -cp "lib/*" -d bin (Get-ChildItem -Recurse src -Filter *.java).FullName
javac -cp "bin;lib-test/*" -d bin-test (Get-ChildItem -Recurse test -Filter *.java).FullName
java -cp "bin;bin-test;lib-test/*" org.junit.runner.JUnitCore co.coopernal.gym.SeguridadTest co.coopernal.gym.PlanMembresiaTest
