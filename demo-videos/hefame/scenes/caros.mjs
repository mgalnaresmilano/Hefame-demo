/**
 * Hefame · caso caros (ES), the advisor's script: the territory agent (Agent Script) finds Farmacia Santa Mónica,
 * the account assistant and the Quoting Agent build a quote that matches Cofares' 3 €/ud without losing margin, the
 * quote agent guards the margin through an approval, and New Contract closes it with document and clauses.
 * Data: `node prepare.mjs reset` before a take and after it. «quoting» creates a quote, «agente-presupuesto»
 * approves it off camera (approval admin, by API) and «contrato» creates the contract.
 * Every figure said here is on screen in the org; the screen wins over the script.
 */
import { narration } from './caros-en.mjs';

const APP = '/lightning/app/c__HEFAME';
const HOME = '/lightning/page/home';
const AGENTS = '/lightning/setup/EinsteinCopilot/home';
const ACCOUNT = '/lightning/r/Account/001ak000044sEhuAAE/view';
const API = '/services/data/v66.0';

export default ({ cards, lang = 'es', t = (v) => (typeof v === 'string' ? v : v.es) }) => {
    let origin;
    let contractId;
    let contractPdf;
    const open = async (ctx, path, ready) => {
        if (!origin) {
            origin = await ctx.signIn('hefame');
            await ctx.go(origin + APP, { wait: 4000 });
        }
        await ctx.go(origin + path, { wait: 1500 });
        await ready();
    };
    const settle = (page) => page.waitForTimeout(2500);
    const shown = (loc) => loc.filter({ visible: true }).first();
    // The analysis console closes when the agent answers, which on a fast run is before the narration gets to it.
    const pointLive = async (r, live, after, ms) =>
        r.point((await shown(live).isVisible()) ? shown(live) : shown(after), ms);
    const until = async (page, check, ms = 120000) => {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            const value = await check().catch(() => false);
            if (value) return value;
            await page.waitForTimeout(1000);
        }
        throw new Error('timed out waiting for the org');
    };
    // Generation is asynchronous: the contract page shows "Processing generate request" until the PDF exists.
    const findContractPdf = async (ctx) => {
        const api = await ctx.api();
        const soql = `SELECT ContentDocumentId FROM ContractDocVerContentDoc WHERE ContractDocumentVersion.ContractId = '${contractId}' AND ContentDocument.FileType = 'PDF' LIMIT 1`;
        const [doc] = (await api.call(`${API}/query?q=${encodeURIComponent(soql)}`)).records;
        return doc?.ContentDocumentId;
    };
    // The console app reopens the tabs of earlier sessions: the take starts from a clean workspace. The tab bar is
    // aria-hidden, so its close buttons are found by title.
    const closeTabs = async (page) => {
        const close = page.locator('button[title^="Close "][title*=" | "]').filter({ visible: true });
        for (let i = 0; i < 25 && !(await close.count()); i++) await page.waitForTimeout(1000);
        for (let i = 0; i < 15 && (await close.count()); i++) {
            await close.first().click({ timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(1000);
        }
    };
    // Salesforce writes «3,00 €» and «8 %» with a no-break space: on-screen text with figures goes through T().
    const T = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/ /g, '[\\s\\u00a0\\u202f]'));
    const scrollInside = async (r, loc, dy, steps = 4) => {
        const box = await loc.boundingBox();
        await r.page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 300));
        for (let i = 0; i < steps; i++) {
            await r.page.mouse.wheel(0, dy / steps);
            await r.page.waitForTimeout(450);
        }
    };
    const quoteAgent = (page) => shown(page.locator('c-hefame-agente-presupuesto'));
    const agentSays = (page, re) => async () => re.test(await quoteAgent(page).innerText());
    const gridCell = async (page, product, column) => {
        const row = await shown(page.locator('[role=row][row-id]').filter({ hasText: product })).getAttribute('row-id');
        const col = await shown(page.locator('[role=columnheader][col-id]').filter({ hasText: column })).getAttribute('col-id');
        return page.locator(`[id="ag-owned-cell-${row}-${col}"]`);
    };
    const gridScroll = (page, { left, top }) => page.evaluate(({ left, top }) => {
        const all = (root, sel, acc = []) => {
            root.querySelectorAll(sel).forEach((e) => acc.push(e));
            root.querySelectorAll('*').forEach((e) => e.shadowRoot && all(e.shadowRoot, sel, acc));
            return acc;
        };
        const seen = (e) => e.getClientRects().length > 0;
        if (left !== undefined) all(document, '.ag-body-horizontal-scroll-viewport').filter(seen).forEach((v) => v.scrollTo({ left, behavior: 'smooth' }));
        if (top !== undefined) all(document, '.ag-body-viewport').filter(seen).forEach((v) => v.scrollTo({ top: top < 0 ? v.scrollHeight : top, behavior: 'smooth' }));
    }, { left, top });

    const scenes = [
        {
            id: 'cover', system: 'card',
            before: (r, ctx) => ctx.show(cards.cover({
                eyebrow: 'Hefame · Agentforce + Revenue Cloud',
                title: t({ es: 'Igualar la oferta de la competencia,', en: "Match the competitor's offer," }),
                highlight: t({ es: 'sin perder margen', en: 'without losing margin' }),
                subtitle: t({ es: 'Del territorio al contrato, con agentes creados en Agent Script', en: 'From territory to contract, with agents built in Agent Script' }),
                chips: ['Agent Script', 'Revenue Cloud', t({ es: 'Contratos', en: 'Contracts' })],
            })),
            phrases: [
                { say: 'Cofares ataca a una farmacia de Hefame con tres euros de descuento por unidad en especialidad cara.' },
                { say: 'Vamos a ver cómo el asesor iguala la oferta sin perder margen: del territorio al contrato, con agentes de Agentforce.' },
            ],
        },
        {
            id: 'home', system: 'agent',
            before: (r, ctx) => open(ctx, HOME, async () => {
                await closeTabs(r.page);
                await ctx.go(origin + HOME, { wait: 1500 });
                await shown(r.page.getByRole('button', { name: /Analizar mi territorio/ })).waitFor({ timeout: 90000 });
                await settle(r.page);
            }),
            phrases: [
                { say: 'El asesor empieza el día en la app de Hefame, en su cuadro de mando comercial.',
                  do: (r) => r.point(shown(r.page.getByText('Cuadro de mando comercial', { exact: false }))) },
                { say: 'Arriba, en su propia home, el agente de análisis del territorio.',
                  do: (r) => r.point(shown(r.page.getByText('Análisis del territorio', { exact: true }))) },
                { say: 'Por detrás no es un componente cualquiera: es un agente de Agentforce creado con Agent Script. Vamos a verlo.' },
            ],
        },
        {
            id: 'agent-script', system: 'agent',
            before: (r, ctx) => open(ctx, AGENTS, async () => {
                await shown(r.page.getByRole('link', { name: 'Agente de análisis de territorio' })).waitFor({ timeout: 90000 });
                await settle(r.page);
            }),
            phrases: [
                { say: 'Estos son los agentes de Hefame, creados con Agent Script: análisis del territorio, gestión de cuentas, presupuestos y el Quoting Agent.',
                  do: async (r) => {
                      for (const name of ['Agente de análisis de territorio', 'Agente de gestión de cuentas', 'Agente inteligente de presupuestos', 'Quoting Agent']) {
                          await r.point(shown(r.page.getByRole('link', { name, exact: true })), 1100);
                      }
                  } },
                { say: 'Abrimos el de análisis del territorio en Agentforce Builder.',
                  do: async (r) => {
                      const link = shown(r.page.getByRole('link', { name: 'Agente de análisis de territorio', exact: true }));
                      const [popup] = await Promise.all([r.page.context().waitForEvent('page', { timeout: 6000 }).catch(() => null), r.click(link)]);
                      await r.offCamera(async () => {
                          if (popup) {
                              await popup.waitForURL(/AgentAuthoring/, { timeout: 60000 });
                              const url = popup.url();
                              await popup.close();
                              await r.page.goto(url, { timeout: 120000 });
                          }
                          await r.page.getByRole('button', { name: 'Script', exact: true }).waitFor({ timeout: 120000 });
                          await r.page.getByRole('button', { name: 'Hide Agent Optimizer' }).click().catch(() => {});
                          await r.page.waitForTimeout(4000);
                      });
                  } },
                { say: 'Su estructura: un router que dirige cada petición del asesor al subagente adecuado. Resumen del territorio, oportunidades o fuera de tema.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText('Agent Router')).last(), 1600);
                      await r.point(shown(r.page.getByRole('button', { name: 'Expand Oportunidades' })), 1400);
                  } },
                { say: 'Y este es su Agent Script: instrucciones, idioma, el router y sus transiciones, en un único fichero con versiones.',
                  do: async (r) => {
                      await r.click(r.page.getByRole('button', { name: 'Script', exact: true }));
                      await r.page.waitForTimeout(2500);
                      await scrollInside(r, r.page.locator('.monaco-editor, [role=code], textarea').first().or(r.page.getByText('start_agent agent_router')).first(), 260, 4);
                  } },
                { say: 'Con un componente LWC y la API de Agentforce, este mismo agente se embebe, con la marca de Hefame, directamente en la home del asesor.' },
            ],
        },
        {
            id: 'territorio', system: 'agent',
            before: (r, ctx) => open(ctx, HOME, async () => {
                await shown(r.page.getByRole('button', { name: /Analizar mi territorio/ })).waitFor({ timeout: 90000 });
                await settle(r.page);
            }),
            phrases: [
                { say: 'De vuelta en la home, el asesor filtra su cartera: solo las farmacias A más.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('combobox', { name: 'Clasificación ABC' })));
                      await r.click(shown(r.page.getByRole('option', { name: /^A\+$/ })));
                  } },
                { say: 'Y le pide al agente que analice su territorio, con ese filtro.',
                  do: (r) => r.click(shown(r.page.getByRole('button', { name: /Analizar mi territorio/ }))) },
                { say: 'Trabaja a la vista: lee las ventas, los compromisos y las ofertas de la competencia, y aplica la política comercial, paso a paso.',
                  do: (r) => pointLive(r, r.page.getByRole('list', { name: 'Pasos del análisis' }), r.page.getByText(/He analizado 57 farmacias/), 3000) },
                { say: 'Y deja su razonamiento, línea a línea.',
                  do: (r) => pointLive(r, r.page.getByRole('log'), r.page.getByText(/Por qué:/), 2000) },
                { say: 'Resultado: 57 farmacias A más analizadas, y seis acciones que concentran 14.275 euros de margen en juego.',
                  do: async (r) => {
                      await r.offCamera(() => shown(r.page.getByText(/He analizado 57 farmacias/)).waitFor({ timeout: 120000 }));
                      await r.point(shown(r.page.getByText(/He analizado 57 farmacias/)));
                  } },
                { say: 'Prioridad uno, urgente: Cofares ofrece tres euros por unidad sobre el PVA en caros a la Farmacia Santa Mónica. 825 euros de margen en juego.',
                  do: (r) => r.point(shown(r.page.getByText(T('Cofares ofrece 3,00 €/ud sobre el PVA')))) },
                { say: 'La clave es no perder esta oportunidad. El asesor prepara la contraoferta.',
                  do: (r) => r.click(shown(r.page.getByRole('button', { name: /Preparar contraoferta/ }))) },
            ],
        },
        {
            id: 'hefame', system: 'card',
            before: (r, ctx) => ctx.show(cards.benefits({
                eyebrow: t({ es: 'Quién es Hefame', en: 'Who Hefame is' }),
                title: t({ es: 'La cooperativa de las farmacias', en: "The pharmacists' cooperative" }),
                items: [
                    { title: t({ es: 'Cooperativa desde 1950', en: 'A cooperative since 1950' }), text: t({ es: 'Nacida en Murcia, propiedad de sus farmacéuticos socios.', en: 'Founded in Murcia, owned by its member pharmacists.' }) },
                    { title: t({ es: 'Tercera distribuidora de España', en: "Spain's third largest distributor" }), text: t({ es: '1.929 M€ de facturación en 2025 y 16 almacenes.', en: '€1,929M revenue in 2025 and 16 warehouses.' }) },
                    { title: t({ es: 'Interapothek, su marca propia', en: 'Interapothek, its own brand' }), text: t({ es: 'En el 80 % de las farmacias de la cooperativa.', en: "In 80% of the cooperative's pharmacies." }) },
                ],
            })),
            phrases: [
                { say: 'Un momento de contexto. Hefame es una cooperativa farmacéutica nacida en Murcia en 1950, propiedad de sus farmacéuticos socios.' },
                { say: 'Es la tercera distribuidora farmacéutica de España, con 1.929 millones de euros de facturación en 2025.' },
                { say: 'Y tiene su propia marca de laboratorio, Interapothek, presente en el 80 % de las farmacias de la cooperativa.' },
            ],
        },
        {
            id: 'escenario', system: 'card',
            before: (r, ctx) => ctx.show(cards.chapter({
                n: '01',
                title: t({ es: 'No perder la oportunidad', en: "Don't lose the opportunity" }),
                text: t({ es: 'Igualar los 3 €/ud de Cofares con un presupuesto competitivo que proteja el margen.', en: "Match Cofares' €3/unit with a competitive quote that protects margin." }),
                who: { name: 'Farmacia Santa Mónica', detail: 'A+ · A06 Alicante', initial: 'S' },
                points: [t({ es: 'Ceder solo donde hay que competir', en: 'Give way only where we must compete' }), t({ es: 'Recuperar con Interapothek, donde Hefame no compite con nadie', en: 'Win it back with Interapothek, where Hefame competes with no one' })],
            })),
            phrases: [
                { say: 'El escenario: no perder la Farmacia Santa Mónica frente a Cofares.' },
                { say: 'Con un presupuesto competitivo que proteja el margen: lo que se cede en caros se neutraliza con los productos de laboratorio propios de Hefame.' },
            ],
        },
        {
            id: 'cuenta', system: 'rlm',
            before: (r, ctx) => open(ctx, ACCOUNT, async () => {
                await shown(r.page.getByRole('tab', { name: /^KPIS 360$/i })).click({ timeout: 90000 });
                await shown(r.page.getByRole('tab', { name: 'Activity', exact: true })).click({ timeout: 30000 }).catch(() => {});
                await shown(r.page.getByRole('button', { name: 'Abrir oportunidad' })).waitFor({ timeout: 90000 });
                await settle(r.page);
            }),
            phrases: [
                { say: 'La ficha de la Farmacia Santa Mónica. Arriba, su maestro de SAP: código de farmacia, relación comercial, clasificación A más, zona y compra de los últimos 12 meses.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText('Código de farmacia', { exact: true })), 1400);
                      await r.point(shown(r.page.getByText('Compra TAM (12 meses)', { exact: true })), 1400);
                  } },
                { say: 'A la derecha, toda su actividad: emails, llamadas, visitas y tareas con la titular.',
                  do: (r) => r.point(shown(r.page.getByText(/Llamada de la titular/)), 2400) },
                { say: 'En KPIs 360, la vista comercial: compra 2,08 millones al año, deja un 8 % de margen y cumple su compromiso al 109,4 %.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText(T('2,08 M€'))), 1500);
                      await r.point(shown(r.page.getByText(T('109,4 %'))), 1500);
                  } },
                { say: 'Y un componente con un prompt que, cada vez que se carga la ficha, prioriza qué oportunidad crear.',
                  do: (r) => r.point(shown(r.page.getByText('¿Qué oportunidad crear?'))) },
                { say: 'La primera, prioridad alta: igualar la oferta en caros. 275 unidades computables y 825 euros de margen en juego.',
                  do: (r) => r.point(shown(r.page.getByText(T('275 ud computables · 825,00 € de margen en juego')))) },
            ],
        },
        {
            id: 'asistente', system: 'agent',
            phrases: [
                { say: 'Antes de abrirla, el asistente de la cuenta, a la derecha.',
                  do: (r) => r.click(shown(r.page.getByRole('tab', { name: 'Agentforce' }))) },
                { say: 'Entra con todo el contexto de la farmacia.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByText('Entrar en Agentforce')));
                      await r.offCamera(() => shown(r.page.getByRole('list', { name: 'Fuentes que analiza el agente' })).waitFor({ timeout: 60000 }));
                  } },
                { say: 'El maestro de SAP, las ventas de 12 meses, el catálogo, los acuerdos, los emails, y la política y la estrategia comercial de Hefame.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Fuentes que analiza el agente' })), 3000) },
                { say: 'Ofrece las peticiones típicas de un comercial. Y también se puede conversar con él.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Peticiones sugeridas' })), 2500) },
                { say: 'Le pedimos maximizar ingresos.',
                  do: (r) => r.click(shown(r.page.getByRole('button', { name: /^Maximizar ingresos/ }))) },
                { say: 'Trabaja paso a paso: la ficha y el maestro SAP, las ventas, el catálogo y los precios, los acuerdos, los emails. Y aplica la política y la estrategia comercial.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Pasos del análisis' })), 3500) },
                { say: 'Y propone opciones justificadas, cada una con su botón para crear la oportunidad.',
                  do: async (r) => {
                      await r.offCamera(() => shown(r.page.getByRole('list', { name: 'Propuestas del agente' })).waitFor({ timeout: 120000 }));
                      const first = shown(r.page.getByRole('list', { name: 'Propuestas del agente' })).getByRole('listitem').first();
                      await r.point(first, 1800);
                      await r.point(shown(first.getByRole('button', { name: /oportunidad/i })), 1500);
                  } },
                { say: 'Combina la lógica de Revenue Cloud, productos, precios y política comercial, con el contexto de la cuenta.',
                  do: (r) => scrollInside(r, shown(r.page.getByRole('list', { name: 'Propuestas del agente' })), 600, 4) },
            ],
        },
        {
            id: 'oportunidad', system: 'rlm',
            phrases: [
                { say: 'Ahora, el camino principal: el asesor abre la oportunidad de igualación.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('button', { name: 'Abrir oportunidad' })));
                      await r.offCamera(async () => {
                          await shown(r.page.getByText('Quoting Agent', { exact: true })).waitFor({ timeout: 90000 });
                          await r.page.waitForTimeout(3000);
                      });
                  } },
                { say: 'Igualación oferta caros, en fase de propuesta. Con sus campos de Hefame: el competidor, el plazo de respuesta y el margen cedido, 825 euros al año.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText('Competidor', { exact: true })), 1300);
                      await r.point(shown(r.page.getByText('Plazo de respuesta', { exact: true })), 1300);
                      await r.point(shown(r.page.getByText('Margen cedido (€/año)', { exact: true })), 1300);
                  } },
                { say: 'Su actividad: la llamada de la titular, la reunión con el departamento de ventas, la visita para presentar la contraoferta.',
                  do: (r) => r.point(shown(r.page.getByText(/Llamada de la titular/)), 2400) },
                { say: 'Y en Related, los productos que ya tiene la oportunidad.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('tab', { name: 'Related' })));
                      await r.page.waitForTimeout(1500);
                      await r.point(shown(r.page.getByRole('heading', { name: /Products/ })), 1800);
                  } },
            ],
        },
        {
            id: 'quoting', system: 'agent',
            phrases: [
                { say: 'A la derecha, el Quoting Agent.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByText('Entrar en Agentforce')));
                      await r.offCamera(() => shown(r.page.getByRole('list', { name: 'Fuentes que analiza el agente' })).waitFor({ timeout: 60000 }));
                  } },
                { say: 'Su contexto: la oportunidad, los emails, las actividades, el cálculo del S951 con las reglas de Revenue Cloud, los compromisos, la política comercial y el catálogo con sus precios.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Fuentes que analiza el agente' })), 3500) },
                { say: 'Le preguntamos: ¿cómo igualo sin perder margen?',
                  do: (r) => r.click(shown(r.page.getByRole('button', { name: /Cómo igualo sin perder margen/ }))) },
                { say: 'Lee la oportunidad, los emails y las actividades, calcula las unidades computables, revisa los compromisos vigentes y aplica la política comercial.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Pasos del análisis' })), 3500) },
                { say: 'Iguala solo en las 275 unidades computables: 825 euros al año. Y evalúa cuatro contrapartidas.',
                  do: async (r) => {
                      await r.offCamera(async () => {
                          await shown(r.page.getByRole('list', { name: 'Opciones del quote' })).waitFor({ timeout: 120000 });
                          await r.page.waitForTimeout(1500);
                      });
                      await r.point(shown(r.page.getByText(/Igualarla solo en las 275 unidades computables/)), 2500);
                  } },
                { say: 'La primera y mejor: ampliar el Rappel genéricos 2026. Sin doble premio, y con un balance de más 4,58 euros.',
                  do: async (r) => {
                      const first = shown(r.page.getByRole('list', { name: 'Opciones del quote' })).getByRole('listitem').first();
                      await r.point(shown(first.getByText('Sin doble premio')), 1500);
                      await r.point(shown(first.getByText(T('+4,58 €'))), 1500);
                  } },
                { say: 'Dice dónde perdemos para competir, los tres euros por unidad en los caros, y dónde ganamos: con las referencias Interapothek que ya compra la farmacia.',
                  do: (r) => r.point(shown(r.page.getByRole('list', { name: 'Opciones del quote' }).getByText(/La farmacia ya cumple el/)), 3000) },
                { say: 'Y descarta lo que la política comercial no permite, como premiar dos veces la misma compra.',
                  do: (r) => r.point(shown(r.page.getByText(/Descartadas por la política comercial/i)), 2500) },
                { say: 'Creamos el presupuesto con esta opción.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('button', { name: 'Crear el presupuesto con esta opción' })));
                      await r.offCamera(async () => {
                          await shown(r.page.getByRole('button', { name: 'Abrir presupuesto' })).waitFor({ timeout: 180000 });
                          await r.page.waitForTimeout(2000);
                      });
                  } },
                { say: 'Presupuesto creado. Lo que cede Hefame, 825 euros; lo que recupera, 829,58. Balance: más 4,58 euros.',
                  do: (r) => r.point(shown(r.page.getByRole('definition').filter({ hasText: T('+4,58 €') })).or(shown(r.page.getByText(T('+4,58 €')))).first(), 2500) },
            ],
        },
        {
            id: 'presupuesto', system: 'rlm',
            phrases: [
                { say: 'El presupuesto ya aparece en Related de la oportunidad. Lo abrimos.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByRole('heading', { name: /Quotes/ })), 1500);
                      await r.click(shown(r.page.getByRole('button', { name: 'Abrir presupuesto' })));
                      await r.offCamera(async () => {
                          await r.page.waitForURL(/\/Quote\//, { timeout: 120000 });
                          await quoteAgent(r.page).waitFor({ timeout: 90000 });
                          await shown(r.page.getByRole('heading', { name: /Quote Line Items/ })).waitFor({ timeout: 90000 });
                          await r.page.waitForTimeout(6000);
                      });
                  } },
                { say: 'Al abrirlo, se refrescan los precios con el motor de pricing de Revenue Cloud.',
                  do: async (r) => {
                      const refresh = shown(r.page.getByRole('link', { name: 'Refresh', exact: true }));
                      if (await refresh.isVisible().catch(() => false)) {
                          await r.click(refresh);
                          await r.offCamera(async () => {
                              await shown(r.page.getByText(/prices were refreshed/)).waitFor({ timeout: 120000 }).catch(() => {});
                              await r.page.waitForTimeout(3000);
                          });
                      }
                  } },
                { say: 'La consola del presupuesto: cada línea con su precio, su cantidad y su descuento.',
                  do: (r) => r.point(shown(r.page.getByRole('heading', { name: /Quote Line Items/ })), 2000) },
                { say: 'Los cinco caros llevan los tres euros de descuento: es lo que cedemos. Las líneas Interapothek lo compensan.',
                  do: async (r) => {
                      await gridScroll(r.page, { left: 330 });
                      await r.page.waitForTimeout(2000);
                      await r.point(await gridCell(r.page, 'Ustekinumab', 'Discount'), 1600);
                      await r.wait(1.6);
                      await r.point(await gridCell(r.page, 'Interapothek Gel', 'Quantity'), 1600);
                  } },
                { say: 'Abajo, el impacto neto en margen: más 4,58 euros al año. Neutralizado.',
                  do: (r) => r.point(shown(r.page.getByText('Impacto neto en margen (€/año)', { exact: false })).last(), 2500) },
                { say: 'Se han respetado los atributos del catálogo, las reglas de pricing y la política comercial de Hefame. Esa inteligencia la ha aplicado el agente.' },
            ],
        },
        {
            id: 'agente-presupuesto', system: 'agent',
            // Lets the scene be recorded again on its own, from the quote the earlier scenes left in the org.
            before: async (r, ctx) => {
                const stray = r.page.locator('button[title^="Close Unable"]').filter({ visible: true });
                while (await stray.count()) await stray.first().click({ timeout: 5000 }).then(() => r.page.waitForTimeout(800));
                if (/\/Quote\//.test(r.page.url())) return;
                await open(ctx, HOME, () => r.page.waitForTimeout(2000));
                const [quote] = (await (await ctx.api()).call(`${API}/query?q=${encodeURIComponent('SELECT Id FROM Quote ORDER BY CreatedDate DESC LIMIT 1')}`)).records;
                await open(ctx, `/lightning/r/Quote/${quote.Id}/view`, async () => {
                    await quoteAgent(r.page).waitFor({ timeout: 90000 });
                    await shown(r.page.getByRole('heading', { name: /Quote Line Items/ })).waitFor({ timeout: 90000 });
                    await r.page.waitForTimeout(6000);
                });
            },
            phrases: [
                { say: 'Al lado de la consola, el agente del presupuesto vigila el margen mientras editamos.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText('Agente del presupuesto', { exact: true })), 2000);
                      // Pricing locks the grid while it recalculates: its toolbar is disabled until it is done. Some runs
                      // leave Reprice All disabled with the grid already editable, so the edit below retries instead.
                      await r.offCamera(() => until(r.page, async () => !(await shown(r.page.getByRole('button', { name: 'Reprice All' })).isDisabled()), 60000).catch(() => {}));
                  } },
                { say: 'Subimos el descuento del Sacubitrilo a cinco euros.',
                  do: async (r) => {
                      await gridScroll(r.page, { left: 330, top: -1 });
                      await r.page.waitForTimeout(1200);
                      const cell = await gridCell(r.page, 'Sacubitrilo', 'Discount');
                      await r.point(cell, 700);
                      const input = cell.locator('input').first();
                      for (let i = 0; i < 12 && !(await input.isVisible()); i++) {
                          await cell.dblclick();
                          await input.waitFor({ timeout: 5000 }).catch(() => {});
                      }
                      await input.waitFor({ timeout: 5000 });
                      await input.selectText();
                      await input.pressSequentially('5', { delay: 150 });
                      await input.press('Enter');
                      await r.page.waitForTimeout(600);
                      await r.click(shown(r.page.getByRole('button', { name: 'Save', exact: true })));
                      await r.offCamera(() => until(r.page, agentSays(r.page, /¿Lo envío a aprobación\?/)));
                  } },
                { say: 'El agente reacciona al momento: cinco euros superan los tres pactados, así que el presupuesto necesita la aprobación del Manager.',
                  do: (r) => r.point(shown(quoteAgent(r.page).getByText(T('lleva 5,00 € de descuento por unidad'))), 3000) },
                { say: 'Le decimos que sí.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('button', { name: 'Sí, envíalo a aprobación' })));
                      await r.offCamera(() => until(r.page, agentSays(r.page, /Enviado\./)));
                  } },
                { say: 'Enviado a aprobación con Revenue Cloud, con su motivo.',
                  do: async (r, ctx) => {
                      await r.point(shown(quoteAgent(r.page).getByText(/^Enviado\./)), 1800);
                      await r.offCamera(async () => {
                          const quoteId = r.page.url().match(/Quote\/(\w{15,18})/)[1];
                          const api = await ctx.api();
                          const q = async (soql) => (await api.call(`${API}/query?q=${encodeURIComponent(soql)}`)).records;
                          let items = [];
                          await until(r.page, async () => (items = await q(`SELECT Id FROM ApprovalWorkItem WHERE RelatedRecordId = '${quoteId}' AND Status = 'Assigned'`)).length > 0, 60000);
                          // The work item sits on the Manager queue: the approval admin decides it, as agreed for the take.
                          for (const w of items) {
                              await api.call(`${API}/actions/standard/overrideApprovalWorkItem`, { method: 'POST', body: { inputs: [{ approvalWorkItemId: w.Id, approvalDecision: 'Approve', comments: 'Aprobado por el Manager' }] } });
                          }
                          await until(r.page, async () => (await q(`SELECT RLM_Approval_Status__c FROM Quote WHERE Id = '${quoteId}'`))[0].RLM_Approval_Status__c === 'Approved', 90000);
                          await until(r.page, async () => shown(quoteAgent(r.page).getByText('Aprobado', { exact: true })).isVisible(), 60000);
                      });
                  } },
                { say: 'El Manager lo aprueba.',
                  do: (r) => r.point(shown(quoteAgent(r.page).getByText('Aprobado', { exact: true })), 1800) },
                { say: 'Pero el impacto neto en margen ha caído a menos 223,42 euros al año.',
                  do: (r) => r.point(shown(r.page.getByText('Impacto neto en margen (€/año)', { exact: false })).last(), 2000) },
                { say: 'La política comercial es clara: hay que subir unidades de productos de laboratorio con margen positivo, donde Hefame no compite con nadie. Se lo pedimos.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('button', { name: /Neutraliza el margen/ })));
                      await r.offCamera(async () => {
                          await until(r.page, agentSays(r.page, /¿La aplico en el presupuesto\?/));
                          await r.page.waitForTimeout(1500);
                      });
                  } },
                { say: 'Propone tres opciones. La óptima: Interapothek Vitamina C, más 150 unidades. La farmacia compra 690 euros más y el neto queda en más 0,08 euros.',
                  do: async (r) => {
                      const best = shown(quoteAgent(r.page).getByRole('listitem').filter({ hasText: 'ÓPTIMA' })).or(shown(quoteAgent(r.page).getByText(T('+150 ud')))).first();
                      await r.point(best, 3500);
                  } },
                { say: 'Aplícala.',
                  do: async (r) => {
                      await r.click(shown(r.page.getByRole('button', { name: 'Sí, aplícala' })));
                      await r.offCamera(async () => {
                          await until(r.page, agentSays(r.page, /Hecho\./));
                          await r.page.waitForTimeout(3000);
                      });
                  } },
                { say: 'Hecho: de 90 a 240 unidades. El margen queda neutralizado, con un impacto neto de más 0,08 euros al año.',
                  do: async (r) => {
                      await r.point(shown(quoteAgent(r.page).getByText(/^Hecho\./)), 2200);
                      await r.point(shown(r.page.getByText('Impacto neto en margen (€/año)', { exact: false })).last(), 1800);
                  } },
            ],
        },
        {
            id: 'contrato', system: 'rlm',
            phrases: [
                { say: 'Último paso: New Contract.',
                  do: async (r, ctx) => {
                      await gridScroll(r.page, { left: 0, top: 0 });
                      await r.scrollTo(0);
                      await r.click(shown(r.page.getByRole('button', { name: 'Show more actions' })));
                      await r.click(shown(r.page.getByRole('menuitem', { name: 'New Contract' })));
                      await r.offCamera(async () => {
                          await r.page.waitForURL(/\/Contract\//, { timeout: 180000 });
                          contractId = r.page.url().match(/Contract\/(\w{15,18})/)[1];
                          await shown(r.page.getByRole('heading', { name: 'Contract Document' })).waitFor({ timeout: 90000 });
                          contractPdf = await until(r.page, () => findContractPdf(ctx), 240000);
                          await r.page.reload({ timeout: 120000 });
                          await shown(r.page.getByRole('heading', { name: 'Contract Document' })).waitFor({ timeout: 90000 });
                          await r.page.waitForTimeout(2500);
                      });
                  } },
                { say: 'Se crea el contrato con sus once productos y el documento del acuerdo, listo para revisar.',
                  do: (r) => r.point(shown(r.page.getByRole('heading', { name: 'Contract Document' })), 2200) },
                { say: 'Con los datos del presupuesto: la farmacia, el presupuesto de origen y doce meses de vigencia.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByText('Source Quote', { exact: true })), 1500);
                      await r.point(shown(r.page.getByText('Contract Term (months)', { exact: true })), 1500);
                  } },
                { say: 'Abrimos el documento del contrato: el acuerdo comercial de suministro, generado con la plantilla de Hefame.',
                  do: async (r) => {
                      await r.point(shown(r.page.getByRole('button', { name: 'View Contract Document' })), 1400);
                      await r.offCamera(async () => {
                          await r.page.goto(`${origin}/lightning/r/ContentDocument/${contractPdf}/view`, { timeout: 120000 });
                          await r.page.waitForTimeout(12000);
                      });
                  } },
                { say: 'Con la marca de Hefame, las cifras del presupuesto y sus líneas de producto.',
                  do: (r) => r.tour(700, 3) },
                { say: 'Y diecisiete cláusulas inteligentes, de la biblioteca de cláusulas de Hefame: las partes, el objeto del acuerdo, los dispositivos de seguridad.',
                  do: async (r) => {
                      // The CLM document viewer renders blank in a headless browser: it only leads to the clauses.
                      await r.offCamera(async () => {
                          await r.page.goto(`${origin}/lightning/r/Contract/${contractId}/view`, { timeout: 120000 });
                          await shown(r.page.getByRole('button', { name: 'View Contract Document' })).click({ timeout: 90000 });
                          await shown(r.page.getByRole('button', { name: 'View Clauses' })).click({ timeout: 90000 });
                          await shown(r.page.getByRole('heading', { name: 'Associated Clauses' })).waitFor({ timeout: 90000 });
                          await r.page.waitForTimeout(2500);
                      });
                      await r.tour(420, 2);
                  } },
                { say: 'Listo para enviarlo a la farmacia a firma con DocuSign.' },
            ],
        },
        {
            id: 'closing', system: 'card',
            before: (r, ctx) => ctx.show(cards.closing({
                title: t({ es: 'Igualar la oferta, sin perder margen', en: 'Match the offer, without losing margin' }),
                subtitle: 'Hefame · Agentforce + Revenue Cloud',
            })),
            phrases: [
                { say: 'Del territorio al contrato: agentes que entienden el negocio de Hefame y protegen su margen en cada paso.' },
                { say: 'Muchas gracias.' },
            ],
        },
    ];
    if (!String(lang).startsWith('en')) return scenes;
    return scenes.map((s) => ({
        ...s,
        phrases: s.phrases.map((f) => {
            if (!(f.say in narration)) throw new Error(`No English narration for: ${f.say}`);
            return { ...f, say: narration[f.say] };
        }),
    }));
};
