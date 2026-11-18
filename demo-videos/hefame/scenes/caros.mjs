/**
 * Hefame · caso caros (ES). One advisor, one pharmacy, one competitor offer: from the advisor's home to the
 * proposal that ties the condition to its counterpart. Data: `node prepare.mjs reset` before a take;
 * «propuesta» creates a quote (spends data), so it runs after «caso» and before the closing cards.
 * Every figure said here is on screen in the org; the screen wins over the live-demo script.
 */
const APP = '/lightning/app/c__RLM_Revenue_Cloud';
const ACCOUNT = '/lightning/r/Account/001ak000044sEhuAAE/view';
const OPPORTUNITY = '/lightning/r/Opportunity/006ak00000gsEvRAAU/view';

export default ({ cards }) => {
    let origin;
    const open = async (ctx, path, ready) => {
        if (!origin) {
            origin = await ctx.signIn('hefame');
            await ctx.go(origin + APP, { wait: 4000 });
        }
        await ctx.go(origin + path, { wait: 1500 });
        await ready();
    };
    const settle = (page) => page.waitForTimeout(2500);

    return [
        {
            id: 'cover', system: 'card',
            before: (r, ctx) => ctx.show(cards.cover({
                eyebrow: 'Hefame · Salesforce Revenue Cloud',
                title: 'Igualar la oferta,',
                highlight: 'sin regalar margen',
                subtitle: 'El caso caros de la Farmacia Santa Mónica',
                chips: ['Farmacia 360', 'Caso calculado', 'Propuesta en un clic'],
            })),
            phrases: [
                { say: 'Cofares ofrece a la Farmacia Santa Mónica tres euros por unidad en especialidad cara.' },
                { say: 'Hefame quiere igualar la oferta. Pero sin regalar margen.' },
            ],
        },
        {
            id: 'hoy', system: 'card',
            before: (r, ctx) => ctx.show(cards.benefits({
                eyebrow: 'Hoy',
                title: '«La dinámica más compleja para el asesor es de dónde rasco»',
                items: [
                    { title: 'Un email', text: 'El asesor pide al departamento que estudie la contraoferta.' },
                    { title: 'Un S951 y una regla de tres', text: 'Alguien calcula a mano qué unidades computan y cuánto cuesta.' },
                    { title: 'SAP, sin la contrapartida', text: 'La condición se graba sola: la farmacia acaba premiada dos veces.' },
                ],
            })),
            phrases: [
                { say: 'Hoy, igualar una oferta empieza con un email al departamento.' },
                { say: 'Alguien saca el S951, hace la regla de tres y calcula cuánto cuesta.' },
                { say: 'Y la condición se graba en SAP sin el compromiso que la justifica: la farmacia acaba premiada dos veces.' },
            ],
        },
        {
            id: 'home', system: 'rlm',
            before: (r, ctx) => open(ctx, '/lightning/page/home', () =>
                r.page.getByRole('heading', { name: /Asesor comercial/ }).waitFor({ timeout: 90000 }).then(() => settle(r.page))),
            phrases: [
                { say: 'En Revenue Cloud, el asesor empieza el día en su cuadro de mando: ciento cincuenta farmacias en una sola pantalla.',
                  do: (r) => r.point(r.page.getByRole('heading', { name: /Asesor comercial/ })) },
                { say: 'Venta y margen de la cartera, frente al objetivo.',
                  do: (r) => r.point(r.page.getByText('26,89 M€').first()) },
                { say: 'Y en rojo, la fuga de margen: condiciones premiadas dos veces, sin contrapartida.',
                  do: (r) => r.point(r.page.getByText('143.843 €').first()) },
                { say: 'Diecisiete contraofertas en curso que hoy esperan un email y un cálculo manual en SAP.',
                  do: (r) => r.point(r.page.getByText(/email al dpto/i).first()) },
                { say: 'Debajo, la evolución de la venta, el mix por sector y las farmacias por venta y margen.',
                  do: (r) => r.tour(520, 3) },
            ],
        },
        {
            id: 'farmacia-360', system: 'rlm',
            before: (r, ctx) => open(ctx, ACCOUNT, () =>
                r.page.getByRole('button', { name: 'Abrir oportunidad' }).waitFor({ timeout: 90000 }).then(() => settle(r.page))),
            phrases: [
                { say: 'La Farmacia Santa Mónica, en su vista 360: la identidad de SAP, su zona, su grupo de precios y su clasificación.',
                  do: (r) => r.point(r.page.getByText(/Socio fiel/).first()) },
                { say: 'Compra 2,08 millones al año, y cumple su compromiso de compras al 109,4 %.',
                  do: (r) => r.point(r.page.getByText('109,4 %').first()) },
                { say: 'En caros, 275 unidades computables de 351 compradas.',
                  do: (r) => r.point(r.page.getByText(/351 caros comprados/).first()) },
                { say: 'El sistema propone qué oportunidad crear, ordenadas por el margen en juego.',
                  do: (r) => r.point(r.page.getByText('¿Qué oportunidad crear?').first()) },
                { say: 'La primera, prioridad alta: igualar la oferta en caros, con 825 euros de margen en juego.',
                  do: (r) => r.point(r.page.getByText(/825,00 € de margen en juego/).first()) },
                { say: 'Y aquí está la palanca: la especialidad cara deja un 2,73 % de margen; la marca propia, un 32,32 %.',
                  do: async (r) => { await r.point(r.page.getByText('2,73 %').first(), 1800); await r.point(r.page.getByText('32,32 %').first(), 1800); } },
                { say: 'Al lado, todo lo que Hefame ya ha acordado con esta farmacia: el rappel de genéricos, sus tramos, el Club Lindor.',
                  do: (r) => r.point(r.page.getByText('Compromisos y proyectos').first()) },
                { say: 'El asesor abre la oportunidad del caso.',
                  do: (r) => r.click(r.page.getByRole('button', { name: 'Abrir oportunidad' })) },
            ],
        },
        {
            id: 'caso', system: 'rlm',
            before: (r, ctx) => open(ctx, OPPORTUNITY, async () => {
                await r.page.getByRole('tab', { name: /caso de la contraoferta/i }).first().click().catch(() => {});
                await r.page.getByText(/Elige la contrapartida/).first().waitFor({ timeout: 90000 });
                await settle(r.page);
            }),
            phrases: [
                { say: 'Esto es lo que hoy hace el departamento a mano. Aquí lo calcula el sistema, en cinco pasos, sobre las ventas reales de la farmacia.',
                  do: (r) => r.point(r.page.getByText(/Igualación oferta competencia/).first()) },
                { say: 'Uno: la oferta de Cofares, tres euros por unidad.',
                  do: (r) => r.point(r.page.getByText(/La oferta de la competencia/i).first()) },
                { say: 'Dos: de 351 caros, computan 275. Lo que va directo de laboratorio, los pedidos especiales con condición y el grupo de compra, no.',
                  do: async (r) => { await r.point(r.page.getByText(/Unidades que computan/i).first(), 1800); await r.point(r.page.getByText(/Excluidas del cómputo/i).first(), 2200); } },
                { say: 'Tres: igualar cuesta 825 euros de margen.',
                  do: (r) => r.point(r.page.getByText(/Margen en juego/i).first()) },
                { say: 'Cuatro: con un 32,32 % de margen en marca propia, recuperarlos exige 212,69 euros al mes de compra adicional.',
                  do: (r) => r.point(r.page.getByText(/Contrapartida en marca propia/i).first()) },
                { say: 'Y cinco: la propuesta. Como la farmacia ya tiene el rappel de genéricos, se suben sus tramos en lugar de pedirle un compromiso nuevo.',
                  do: (r) => r.point(r.page.getByText(/Propuesta a la farmacia/i).first()) },
                { say: 'Los tramos pasan de 400, 600 y 850 euros al mes a unos 613, 813 y 1.063.',
                  do: (r) => r.point(r.page.getByText(/tramos propuestos/).first()) },
                { say: 'Debajo, las contrapartidas posibles. Todas recuperan los 825 euros, pero no todas cuestan lo mismo.',
                  do: (r) => r.point(r.page.getByText(/Elige la contrapartida/).first()) },
                { say: 'La recomendada: ampliar el rappel de genéricos.',
                  do: (r) => r.point(r.page.getByText('RECOMENDADA', { exact: false }).first()) },
                { say: 'Un compromiso nuevo de marca propia lleva un aviso: se solapa con el proyecto vigente y premiaría dos veces la misma compra.',
                  do: (r) => r.point(r.page.getByText(/Se solapa con el proyecto vigente/).first()) },
                { say: 'Genéricos, caros adicionales o transfer piden mucho más volumen para el mismo margen.',
                  do: (r) => r.point(r.page.getByText('Transfer compartido', { exact: true }).first()) },
            ],
        },
        {
            id: 'propuesta', system: 'rlm',
            before: (r, ctx) => open(ctx, OPPORTUNITY, async () => {
                await r.page.getByRole('tab', { name: /caso de la contraoferta/i }).first().click().catch(() => {});
                await r.page.getByText(/Elige la contrapartida/).first().waitFor({ timeout: 90000 });
                await r.page.getByText('RECOMENDADA', { exact: false }).first().scrollIntoViewIfNeeded();
                await settle(r.page);
            }),
            phrases: [
                { say: 'El asesor elige la contrapartida recomendada y crea la propuesta con un clic.',
                  do: async (r) => {
                      await r.click(r.page.getByRole('button', { name: 'Crear propuesta' }).first());
                      await r.offCamera(async () => {
                          await r.page.waitForURL(/\/Quote\//, { timeout: 120000 });
                          await r.page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 90000 });
                          await r.page.waitForTimeout(6000);
                      });
                  } },
                { say: 'El presupuesto nace con el bundle de la contraoferta: la condición de cada caro y su contrapartida en marca propia.',
                  do: (r) => r.tour(480, 2) },
                { say: 'La condición y su contrapartida viajan juntas, en el mismo presupuesto. Ya no se puede grabar una sin la otra.',
                  do: (r) => r.tour(480, 2) },
            ],
        },
        {
            id: 'recap', system: 'card',
            before: (r, ctx) => ctx.show(cards.recap({
                eyebrow: 'Lo que cambia',
                title: 'Del email y la regla de tres, a una propuesta con reglas',
                groups: [
                    ['El asesor', ['Ve la fuga de margen de su cartera', 'Tiene el 360 de lo pactado con cada farmacia']],
                    ['El caso', ['Unidades que computan, según las reglas de Hefame', 'Coste de igualar y contrapartida, calculados']],
                    ['La propuesta', ['Condición y contrapartida en el mismo presupuesto', 'Sin premiar dos veces la misma compra']],
                ],
            })),
            phrases: [
                { say: 'El asesor ve dónde se escapa el margen y todo lo pactado con cada farmacia.' },
                { say: 'El caso se calcula con las reglas de Hefame, no con una regla de tres.' },
                { say: 'Y la propuesta ata la condición a su contrapartida, sin premiar dos veces la misma compra.' },
            ],
        },
        {
            id: 'closing', system: 'card',
            before: (r, ctx) => ctx.show(cards.closing({
                title: '«Le llega algo que está ya preaprobado por vuestras reglas»',
                subtitle: 'Hefame · Salesforce Revenue Cloud',
            })),
            phrases: [
                { say: 'Al departamento le llega algo que ya está preaprobado por las reglas de Hefame, dentro de Revenue Cloud.' },
                { say: 'Gracias.' },
            ],
        },
    ];
};
