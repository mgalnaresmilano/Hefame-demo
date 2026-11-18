/**
 * Short video: one persona, one story. Every phrase in both languages; every visible label in a locator as a
 * regex with both languages. Scenes that depend on each other: say so here (e.g. «checkout after basket»).
 */
export default ({ t, cards }) => [
    {
        id: 'cover', system: 'card',
        before: (r, ctx) => ctx.show(cards.cover({
            eyebrow: 'Salesforce',
            title: t({ en: 'Acme,', es: 'Acme,' }),
            highlight: t({ en: 'one store for every customer', es: 'una tienda para cada cliente' }),
            subtitle: t({ en: 'A five-minute tour with Jane.', es: 'Cinco minutos con Jane.' }),
            chips: ['B2C Commerce', 'Agentforce'],
        })),
        phrases: [{ say: t({ en: 'This is Acme, and this is Jane.', es: 'Esto es Acme, y esta es Jane.' }) }],
    },
    {
        id: 'home', system: 'store',
        before: (r, ctx) => ctx.go('/'),
        phrases: [
            { say: t({ en: 'Jane opens the store.', es: 'Jane abre la tienda.' }), do: (r) => r.tour(500, 2) },
            { say: t({ en: 'And goes straight to what she needs.', es: 'Y va directa a lo que necesita.' }),
              do: (r) => r.point(r.page.getByRole('link').first()) },
        ],
    },
    {
        id: 'closing', system: 'card',
        before: (r, ctx) => ctx.show(cards.closing({ title: t({ en: 'Thank you', es: 'Gracias' }), subtitle: 'Acme · Salesforce' })),
        phrases: [{ say: t({ en: 'Thank you for watching.', es: 'Gracias por vernos.' }) }],
    },
];
