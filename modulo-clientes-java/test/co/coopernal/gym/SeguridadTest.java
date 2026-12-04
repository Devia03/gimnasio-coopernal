package co.coopernal.gym;

import co.coopernal.gym.seguridad.Seguridad;
import org.junit.Test;

import static org.junit.Assert.*;

/** Pruebas unitarias del cifrado de contrasenas. */
public class SeguridadTest {

    @Test
    public void contrasenaCorrectaSeVerifica() {
        String sal = Seguridad.generarSal();
        String hash = Seguridad.calcularHash("Coopernal2026".toCharArray(), sal);
        assertTrue(Seguridad.verificar("Coopernal2026".toCharArray(), sal, hash));
    }

    @Test
    public void contrasenaIncorrectaSeRechaza() {
        String sal = Seguridad.generarSal();
        String hash = Seguridad.calcularHash("Coopernal2026".toCharArray(), sal);
        assertFalse(Seguridad.verificar("coopernal2026".toCharArray(), sal, hash));
    }

    @Test
    public void hashNoContieneLaContrasena() {
        String sal = Seguridad.generarSal();
        String hash = Seguridad.calcularHash("Coopernal2026".toCharArray(), sal);
        assertFalse(hash.contains("Coopernal2026"));
    }

    @Test
    public void mismaContrasenaConSalDistintaDaHashDistinto() {
        char[] clave = "Coopernal2026".toCharArray();
        String hash1 = Seguridad.calcularHash(clave, Seguridad.generarSal());
        String hash2 = Seguridad.calcularHash(clave, Seguridad.generarSal());
        assertNotEquals(hash1, hash2);
    }

    @Test
    public void salesSonAleatorias() {
        assertNotEquals(Seguridad.generarSal(), Seguridad.generarSal());
    }
}
