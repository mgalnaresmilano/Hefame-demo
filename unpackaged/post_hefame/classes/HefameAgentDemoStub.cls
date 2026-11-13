/**
 * Acción invocable de demostración para los agentes Agent Script de Hefame.
 * Devuelve respuestas fijas según la operación; no consulta ni modifica datos.
 */
public with sharing class HefameAgentDemoStub {

    public class Peticion {
        @InvocableVariable(label='Operación' description='Identificador de la operación del agente' required=true)
        public String operacion;

        @InvocableVariable(label='Consulta' description='Petición del usuario en lenguaje natural')
        public String consulta;
    }

    public class Resultado {
        @InvocableVariable(label='Respuesta' description='Respuesta del agente')
        public String respuesta;
    }

    @InvocableMethod(label='Hefame · Acción de agente (demo)' description='Devuelve una respuesta de demostración para los agentes Hefame.' category='Hefame')
    public static List<Resultado> ejecutar(List<Peticion> peticiones) {
        List<Resultado> resultados = new List<Resultado>();
        for (Peticion peticion : peticiones) {
            Resultado resultado = new Resultado();
            resultado.respuesta = responder(peticion.operacion);
            resultados.add(resultado);
        }
        return resultados;
    }

    private static String responder(String operacion) {
        switch on operacion {
            when 'ventas_territorio' {
                return 'Territorio Levante: 312 farmacias activas, ventas de 4,8 M€ en el trimestre (+4,2 % interanual).';
            }
            when 'farmacias_riesgo' {
                return '3 farmacias con caída de compra superior al 15 %: Farmacia Central Elche, Farmacia del Mar y Farmacia San Blas.';
            }
            when 'ruta_visitas' {
                return 'Ruta propuesta para esta semana: lunes Elche (4 visitas), miércoles Alicante (5 visitas), viernes Benidorm (3 visitas).';
            }
            when 'resumen_cuenta' {
                return 'Farmacia socia desde 2014, compra media mensual de 38.000 €, cumplimiento del contrato al 92 %.';
            }
            when 'historico_pedidos' {
                return 'Últimos 6 meses: 41 pedidos, ticket medio de 5.600 €, crecimiento en dermocosmética del 11 %.';
            }
            when 'siguiente_accion' {
                return 'Siguiente acción recomendada: proponer la ampliación del contrato de parafarmacia con un rappel escalonado.';
            }
            when 'buscar_productos' {
                return 'Encontrados 5 productos que encajan: Programa Dermocosmética Plus, Servicio Logístico Premium, Pack OTC Invierno, Formación Farmacia y Analítica de Ventas.';
            }
            when 'crear_presupuesto' {
                return 'Presupuesto PRE-2026-0148 creado en estado Borrador para la oportunidad actual.';
            }
            when 'anadir_lineas' {
                return 'Líneas añadidas al presupuesto. Total provisional: 64.250 € con un margen del 18,4 %.';
            }
            when 'calcular_margen' {
                return 'Margen del presupuesto: 18,4 %, dentro de la banda objetivo (16-22 %). Balance de margen: verde.';
            }
            when 'proponer_descuento' {
                return 'Contraoferta sugerida: 3 % de descuento en logística a cambio de un compromiso de volumen de 12 meses. Margen resultante: 17,1 %.';
            }
            when 'validar_politica' {
                return 'La propuesta cumple la política comercial. No requiere aprobación del director regional.';
            }
            when else {
                return 'Operación completada.';
            }
        }
    }
}
