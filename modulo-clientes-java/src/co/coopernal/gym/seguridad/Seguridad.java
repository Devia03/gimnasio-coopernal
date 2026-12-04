package co.coopernal.gym.seguridad;

import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/**
 * Cifrado de contrasenas con PBKDF2 (HmacSHA256) y sal aleatoria.
 * Las contrasenas nunca se guardan en texto plano.
 */
public final class Seguridad {

    private static final String ALGORITMO = "PBKDF2WithHmacSHA256";
    private static final int ITERACIONES = 120_000;
    private static final int LONGITUD_BITS = 256;
    private static final int BYTES_SAL = 16;
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private Seguridad() {
    }

    /** Genera una sal aleatoria codificada en Base64. */
    public static String generarSal() {
        byte[] sal = new byte[BYTES_SAL];
        ALEATORIO.nextBytes(sal);
        return Base64.getEncoder().encodeToString(sal);
    }

    /** Calcula el hash de una contrasena con la sal indicada. */
    public static String calcularHash(char[] contrasena, String sal) {
        try {
            PBEKeySpec especificacion = new PBEKeySpec(contrasena, Base64.getDecoder().decode(sal), ITERACIONES, LONGITUD_BITS);
            byte[] hash = SecretKeyFactory.getInstance(ALGORITMO).generateSecret(especificacion).getEncoded();
            especificacion.clearPassword();
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException | InvalidKeySpecException e) {
            throw new IllegalStateException("No se pudo cifrar la contrasena", e);
        }
    }

    /** Verifica una contrasena comparando su hash en tiempo constante. */
    public static boolean verificar(char[] contrasena, String sal, String hashGuardado) {
        byte[] calculado = Base64.getDecoder().decode(calcularHash(contrasena, sal));
        byte[] guardado = Base64.getDecoder().decode(hashGuardado);
        return MessageDigest.isEqual(calculado, guardado);
    }
}
