package co.coopernal.gym;

import co.coopernal.gym.modelo.PlanMembresia;
import co.coopernal.gym.modelo.Usuario;
import org.junit.Test;

import static org.junit.Assert.*;

/** Pruebas unitarias de los planes de membresia y de los roles. */
public class PlanMembresiaTest {

    @Test
    public void buscaPlanSinImportarMayusculasNiEspacios() {
        assertEquals(PlanMembresia.ANUAL, PlanMembresia.desdeNombre("  anual "));
        assertEquals(PlanMembresia.MENSUAL, PlanMembresia.desdeNombre("MENSUAL"));
    }

    @Test
    public void planInexistenteRetornaNull() {
        assertNull(PlanMembresia.desdeNombre("Semestral"));
    }

    @Test
    public void planNuloRetornaNullSinError() {
        assertNull(PlanMembresia.desdeNombre(null));
    }

    @Test
    public void duracionYValorDeCadaPlan() {
        assertEquals(1, PlanMembresia.MENSUAL.getMeses());
        assertEquals(3, PlanMembresia.TRIMESTRAL.getMeses());
        assertEquals(12, PlanMembresia.ANUAL.getMeses());
        assertEquals(80000, PlanMembresia.MENSUAL.getValor(), 0.001);
        assertEquals(220000, PlanMembresia.TRIMESTRAL.getValor(), 0.001);
        assertEquals(800000, PlanMembresia.ANUAL.getValor(), 0.001);
    }

    @Test
    public void soloElAdministradorTienePermisosDeAdministrador() {
        Usuario admin = new Usuario();
        admin.setRol(Usuario.Rol.ADMINISTRADOR);
        Usuario recepcion = new Usuario();
        recepcion.setRol(Usuario.Rol.RECEPCION);
        assertTrue(admin.esAdministrador());
        assertFalse(recepcion.esAdministrador());
    }
}
