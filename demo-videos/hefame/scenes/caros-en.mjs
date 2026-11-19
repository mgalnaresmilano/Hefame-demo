/**
 * The English narration of caros.mjs, keyed by the Spanish phrase it replaces (the screen, the org and the
 * actions stay the same). Figures are written in words: a cloned voice garbles digits.
 */
export const narration = {
    'Cofares ataca a una farmacia de Hefame con tres euros de descuento por unidad en especialidad cara.':
        'Cofares is going after a Hefame pharmacy with a three euro discount per unit on high-value specialty drugs.',
    'Vamos a ver cómo el asesor iguala la oferta sin perder margen: del territorio al contrato, con agentes de Agentforce.':
        "Let's see how the sales rep matches that offer without losing margin: from territory to contract, with Agentforce agents.",
    'El asesor empieza el día en la app de Hefame, en su cuadro de mando comercial.':
        'The rep starts the day in the Hefame app, on the sales dashboard.',
    'Arriba, en su propia home, el agente de análisis del territorio.':
        'At the top of the home page sits the territory analysis agent.',
    'Por detrás no es un componente cualquiera: es un agente de Agentforce creado con Agent Script. Vamos a verlo.':
        "Behind it there is no ordinary component: it's an Agentforce agent built with Agent Script. Let's take a look.",
    'Estos son los agentes de Hefame, creados con Agent Script: análisis del territorio, gestión de cuentas, presupuestos y el Quoting Agent.':
        "These are Hefame's agents, built with Agent Script: territory analysis, account management, quotes, and the Quoting Agent.",
    'Abrimos el de análisis del territorio en Agentforce Builder.':
        'We open the territory analysis agent in Agentforce Builder.',
    'Su estructura: un router que dirige cada petición del asesor al subagente adecuado. Resumen del territorio, oportunidades o fuera de tema.':
        "Its structure: a router that sends each of the rep's requests to the right subagent. Territory summary, opportunities, or off topic.",
    'Y este es su Agent Script: instrucciones, idioma, el router y sus transiciones, en un único fichero con versiones.':
        'And this is its Agent Script: instructions, language, the router and its transitions, in a single versioned file.',
    'Con un componente LWC y la API de Agentforce, este mismo agente se embebe, con la marca de Hefame, directamente en la home del asesor.':
        "With a Lightning Web Component and the Agentforce API, this same agent is embedded, with Hefame's branding, right on the rep's home page.",
    'De vuelta en la home, el asesor filtra su cartera: solo las farmacias A más.':
        'Back on the home page, the rep filters the portfolio down to A-plus pharmacies only.',
    'Y le pide al agente que analice su territorio, con ese filtro.':
        'And asks the agent to analyze the territory with that filter.',
    'Trabaja a la vista: lee las ventas, los compromisos y las ofertas de la competencia, y aplica la política comercial, paso a paso.':
        "It works in plain sight: it reads sales, commitments and competitors' offers, and applies the commercial policy, step by step.",
    'Y deja su razonamiento, línea a línea.':
        'And it leaves its reasoning, line by line.',
    'Resultado: 57 farmacias A más analizadas, y seis acciones que concentran 14.275 euros de margen en juego.':
        'The result: fifty-seven A-plus pharmacies analyzed, and six actions with fourteen thousand two hundred seventy-five euros of margin at stake.',
    'Prioridad uno, urgente: Cofares ofrece tres euros por unidad sobre el PVA en caros a la Farmacia Santa Mónica. 825 euros de margen en juego.':
        'Priority one, urgent: Cofares is offering Farmacia Santa Mónica three euros per unit off the list price on high-value drugs. Eight hundred twenty-five euros of margin at stake.',
    'La clave es no perder esta oportunidad. El asesor prepara la contraoferta.':
        "The key is not to lose this opportunity. The rep prepares a counteroffer.",
    'Un momento de contexto. Hefame es una cooperativa farmacéutica nacida en Murcia en 1950, propiedad de sus farmacéuticos socios.':
        'A bit of context. Hefame is a pharmaceutical cooperative founded in Murcia in nineteen fifty, owned by its member pharmacists.',
    'Es la tercera distribuidora farmacéutica de España, con 1.929 millones de euros de facturación en 2025.':
        "It is Spain's third largest pharmaceutical distributor, with one thousand nine hundred twenty-nine million euros in revenue in twenty twenty-five.",
    'Y tiene su propia marca de laboratorio, Interapothek, presente en el 80 % de las farmacias de la cooperativa.':
        "And it has its own laboratory brand, Interapothek, found in eighty percent of the cooperative's pharmacies.",
    'El escenario: no perder la Farmacia Santa Mónica frente a Cofares.':
        'The scenario: keep Farmacia Santa Mónica from switching to Cofares.',
    'Con un presupuesto competitivo que proteja el margen: lo que se cede en caros se neutraliza con los productos de laboratorio propios de Hefame.':
        "With a competitive quote that protects margin: what we give away on high-value drugs is offset by Hefame's own laboratory products.",
    'La ficha de la Farmacia Santa Mónica. Arriba, su maestro de SAP: código de farmacia, relación comercial, clasificación A más, zona y compra de los últimos 12 meses.':
        "Farmacia Santa Mónica's account. At the top, its SAP master data: pharmacy code, relationship, A-plus rating, zone, and purchases over the last twelve months.",
    'A la derecha, toda su actividad: emails, llamadas, visitas y tareas con la titular.':
        "On the right, all of its activity: emails, calls, visits and tasks with the owner.",
    'En KPIs 360, la vista comercial: compra 2,08 millones al año, deja un 8 % de margen y cumple su compromiso al 109,4 %.':
        'In KPIs three sixty, the commercial view: it buys two point oh eight million a year, leaves an eight percent margin, and meets its commitment at one hundred nine point four percent.',
    'Y un componente con un prompt que, cada vez que se carga la ficha, prioriza qué oportunidad crear.':
        'And a component with a prompt that, every time the account loads, ranks which opportunity to create.',
    'La primera, prioridad alta: igualar la oferta en caros. 275 unidades computables y 825 euros de margen en juego.':
        'The first one, high priority: match the offer on high-value drugs. Two hundred seventy-five eligible units and eight hundred twenty-five euros of margin at stake.',
    'Antes de abrirla, el asistente de la cuenta, a la derecha.':
        'Before opening it, the account assistant, on the right.',
    'Entra con todo el contexto de la farmacia.':
        "It comes in with the pharmacy's full context.",
    'El maestro de SAP, las ventas de 12 meses, el catálogo, los acuerdos, los emails, y la política y la estrategia comercial de Hefame.':
        "SAP master data, twelve months of sales, the catalog, agreements, emails, and Hefame's commercial policy and strategy.",
    'Ofrece las peticiones típicas de un comercial. Y también se puede conversar con él.':
        'It offers the requests a sales rep typically makes. And you can also simply chat with it.',
    'Le pedimos maximizar ingresos.':
        'We ask it to maximize revenue.',
    'Trabaja paso a paso: la ficha y el maestro SAP, las ventas, el catálogo y los precios, los acuerdos, los emails. Y aplica la política y la estrategia comercial.':
        'It works step by step: account and SAP master data, sales, catalog and prices, agreements and emails. Then it applies the commercial policy and strategy.',
    'Y propone opciones justificadas, cada una con su botón para crear la oportunidad.':
        'And it proposes justified options, each with its own button to create the opportunity.',
    'Combina la lógica de Revenue Cloud, productos, precios y política comercial, con el contexto de la cuenta.':
        'It combines Revenue Cloud logic, products, prices and commercial policy, with the context of the account.',
    'Ahora, el camino principal: el asesor abre la oportunidad de igualación.':
        'Now, the main path: the rep opens the price-matching opportunity.',
    'Igualación oferta caros, en fase de propuesta. Con sus campos de Hefame: el competidor, el plazo de respuesta y el margen cedido, 825 euros al año.':
        "The price-match opportunity, in the proposal stage. With Hefame's own fields: the competitor, the response deadline and the margin conceded, eight hundred twenty-five euros a year.",
    'Su actividad: la llamada de la titular, la reunión con el departamento de ventas, la visita para presentar la contraoferta.':
        "Its activity: the owner's call, the meeting with the sales department, the visit to present the counteroffer.",
    'Y en Related, los productos que ya tiene la oportunidad.':
        'And under Related, the products already on the opportunity.',
    'A la derecha, el Quoting Agent.':
        'On the right, the Quoting Agent.',
    'Su contexto: la oportunidad, los emails, las actividades, el cálculo del S951 con las reglas de Revenue Cloud, los compromisos, la política comercial y el catálogo con sus precios.':
        'Its context: the opportunity, emails, activities, the S nine fifty-one calculation with Revenue Cloud rules, commitments, the commercial policy, and the catalog with its prices.',
    'Le preguntamos: ¿cómo igualo sin perder margen?':
        'We ask it: how do I match this without losing margin?',
    'Lee la oportunidad, los emails y las actividades, calcula las unidades computables, revisa los compromisos vigentes y aplica la política comercial.':
        'It reads the opportunity, the emails and the activities, works out the eligible units, checks the current commitments, and applies the commercial policy.',
    'Iguala solo en las 275 unidades computables: 825 euros al año. Y evalúa cuatro contrapartidas.':
        'It matches only on the two hundred seventy-five eligible units: eight hundred twenty-five euros a year. And it weighs four trade-offs.',
    'La primera y mejor: ampliar el Rappel genéricos 2026. Sin doble premio, y con un balance de más 4,58 euros.':
        'The first and best: extend the twenty twenty-six generics volume rebate. No double reward, and a net balance of plus four euros fifty-eight.',
    'Dice dónde perdemos para competir, los tres euros por unidad en los caros, y dónde ganamos: con las referencias Interapothek que ya compra la farmacia.':
        'It shows where we lose to compete, the three euros per unit on high-value drugs, and where we win: with the Interapothek products the pharmacy already buys.',
    'Y descarta lo que la política comercial no permite, como premiar dos veces la misma compra.':
        "And it rules out what the commercial policy doesn't allow, such as rewarding the same purchase twice.",
    'Creamos el presupuesto con esta opción.':
        'We create the quote with this option.',
    'Presupuesto creado. Lo que cede Hefame, 825 euros; lo que recupera, 829,58. Balance: más 4,58 euros.':
        'The quote is created. Hefame gives away eight hundred twenty-five euros and wins back eight hundred twenty-nine fifty-eight. Balance: plus four euros fifty-eight.',
    'El presupuesto ya aparece en Related de la oportunidad. Lo abrimos.':
        "The quote now shows up under the opportunity's Related tab. Let's open it.",
    'Al abrirlo, se refrescan los precios con el motor de pricing de Revenue Cloud.':
        'As it opens, prices are refreshed by the Revenue Cloud pricing engine.',
    'La consola del presupuesto: cada línea con su precio, su cantidad y su descuento.':
        'The quote console: every line with its price, quantity and discount.',
    'Los cinco caros llevan los tres euros de descuento: es lo que cedemos. Las líneas Interapothek lo compensan.':
        'The five high-value drugs carry the three euro discount: that is what we give away. The Interapothek lines make up for it.',
    'Abajo, el impacto neto en margen: más 4,58 euros al año. Neutralizado.':
        'Below, the net margin impact: plus four euros fifty-eight a year. Neutralized.',
    'Se han respetado los atributos del catálogo, las reglas de pricing y la política comercial de Hefame. Esa inteligencia la ha aplicado el agente.':
        "Catalog attributes, pricing rules and Hefame's commercial policy have all been respected. The agent applied that intelligence.",
    'Al lado de la consola, el agente del presupuesto vigila el margen mientras editamos.':
        'Next to the console, the quote agent watches the margin while we edit.',
    'Subimos el descuento del Sacubitrilo a cinco euros.':
        'We raise the discount on sacubitril to five euros.',
    'El agente reacciona al momento: cinco euros superan los tres pactados, así que el presupuesto necesita la aprobación del Manager.':
        'The agent reacts right away: five euros is more than the three agreed, so the quote needs the manager\'s approval.',
    'Le decimos que sí.':
        'We say yes.',
    'Enviado a aprobación con Revenue Cloud, con su motivo.':
        'Sent for approval through Revenue Cloud, with its reason.',
    'El Manager lo aprueba.':
        'The manager approves it.',
    'Pero el impacto neto en margen ha caído a menos 223,42 euros al año.':
        'But the net margin impact has now fallen: minus two hundred and twenty-three euros forty-two per year.',
    'La política comercial es clara: hay que subir unidades de productos de laboratorio con margen positivo, donde Hefame no compite con nadie. Se lo pedimos.':
        'The commercial policy is clear: add units of laboratory products with a positive margin, where Hefame competes with no one. So we ask for that.',
    'Propone tres opciones. La óptima: Interapothek Vitamina C, más 150 unidades. La farmacia compra 690 euros más y el neto queda en más 0,08 euros.':
        'It proposes three options. The best one: Interapothek Vitamin C, plus one hundred fifty units. The pharmacy buys six hundred ninety euros more, and the net comes to plus eight cents.',
    'Aplícala.':
        'Apply it.',
    'Hecho: de 90 a 240 unidades. El margen queda neutralizado, con un impacto neto de más 0,08 euros al año.':
        'Done: from ninety to two hundred forty units. The margin is neutralized, with a net impact of plus eight cents a year.',
    'Último paso: New Contract.':
        'Last step: New Contract.',
    'Se crea el contrato con sus once productos y el documento del acuerdo, listo para revisar.':
        'The contract is created with its eleven products and the agreement document, ready for review.',
    'Con los datos del presupuesto: la farmacia, el presupuesto de origen y doce meses de vigencia.':
        'With the data from the quote: the pharmacy, the source quote, and a twelve month term.',
    'Abrimos el documento del contrato: el acuerdo comercial de suministro, generado con la plantilla de Hefame.':
        "We open the contract document: the commercial supply agreement, generated from Hefame's template.",
    'Con la marca de Hefame, las cifras del presupuesto y sus líneas de producto.':
        "With Hefame's branding, the figures from the quote, and its product lines.",
    'Y diecisiete cláusulas inteligentes, de la biblioteca de cláusulas de Hefame: las partes, el objeto del acuerdo, los dispositivos de seguridad.':
        "And seventeen smart clauses from Hefame's clause library: the parties, the purpose of the agreement, the safety features.",
    'Listo para enviarlo a la farmacia a firma con DocuSign.':
        'Ready to send to the pharmacy for signature with DocuSign.',
    'Del territorio al contrato: agentes que entienden el negocio de Hefame y protegen su margen en cada paso.':
        "From territory to contract: agents that understand Hefame's business and protect its margin at every step.",
    'Muchas gracias.':
        'Thank you very much.',
};
