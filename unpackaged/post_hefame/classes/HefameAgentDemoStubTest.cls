@IsTest
private class HefameAgentDemoStubTest {

    @IsTest
    static void devuelveUnaRespuestaPorOperacion() {
        List<String> operaciones = new List<String>{
            'ventas_territorio', 'farmacias_riesgo', 'ruta_visitas',
            'resumen_cuenta', 'historico_pedidos', 'siguiente_accion',
            'buscar_productos', 'crear_presupuesto', 'anadir_lineas',
            'calcular_margen', 'proponer_descuento', 'validar_politica',
            'desconocida'
        };
        List<HefameAgentDemoStub.Peticion> peticiones = new List<HefameAgentDemoStub.Peticion>();
        for (String operacion : operaciones) {
            HefameAgentDemoStub.Peticion peticion = new HefameAgentDemoStub.Peticion();
            peticion.operacion = operacion;
            peticion.consulta = 'prueba';
            peticiones.add(peticion);
        }

        Test.startTest();
        List<HefameAgentDemoStub.Resultado> resultados = HefameAgentDemoStub.ejecutar(peticiones);
        Test.stopTest();

        Assert.areEqual(operaciones.size(), resultados.size(), 'Debe haber un resultado por petición');
        for (HefameAgentDemoStub.Resultado resultado : resultados) {
            Assert.isTrue(String.isNotBlank(resultado.respuesta), 'Cada resultado debe tener respuesta');
        }
        Assert.areEqual('Operación completada.', resultados[resultados.size() - 1].respuesta, 'Operación desconocida usa la respuesta por defecto');
    }
}
