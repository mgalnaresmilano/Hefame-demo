/** Self-test scenes: a cover card, then a product page with a hidden radio, typing and a button. */
export default ({ t, cards }) => [
    {
        id: 'cover', system: 'card',
        before: (r, ctx) => ctx.show(cards.cover({ eyebrow: 'Self-test', title: 'Demo video', highlight: 'engine', subtitle: t({ en: 'If you can hear this, the voice works.', es: 'Si oyes esto, la voz funciona.' }), chips: ['Playwright', 'edge-tts', 'ffmpeg'] })),
        phrases: [{ say: t({ en: 'This is the demo video engine checking itself.', es: 'Este es el motor de vídeos de demo comprobándose a sí mismo, con Salesforce B2C Commerce.' }) }],
    },
    {
        id: 'product', system: 'store',
        before: (r, ctx) => ctx.go('page.html'),
        phrases: [
            { say: t({ en: 'A product page. The e-mail in the header is blurred.', es: 'Una ficha de producto. El correo de la cabecera sale difuminado.' }),
              do: (r) => r.point(r.page.locator('header span')) },
            { say: t({ en: 'Pick size M: the radio is hidden under its label.', es: 'Elige la talla M: el botón está oculto bajo su etiqueta.' }),
              do: (r) => r.click(r.page.getByRole('radio', { name: 'M' })) },
            { say: t({ en: 'Type a note, and add it to the basket.', es: 'Escribe una nota y añádelo a la cesta, por 129 €.' }),
              do: async (r) => { await r.type(r.page.locator('#note'), 'Happy birthday'); await r.click(r.page.getByRole('button', { name: 'Add to basket' })); } },
            { say: t({ en: 'Done.', es: 'Hecho.' }), do: (r) => r.point(r.page.locator('#done')) },
        ],
    },
    {
        // A phone-sized page (an e-mail or SMS as the customer sees it): phone viewport in before, restored in after.
        id: 'phone', system: 'card', mobile: true,
        before: async (r, ctx) => {
            await r.page.setViewportSize({ width: 390, height: 790 });
            await ctx.show(`<html><body style="margin:0;font-family:-apple-system,Helvetica,sans-serif;background:#fff">
              <div style="background:#0b5cd5;color:#fff;padding:28px 22px;font-size:22px;font-weight:700">Acme Outfitters</div>
              <div style="padding:22px"><h2 style="margin:0 0 10px">Still thinking about it?</h2><p style="color:#475569">Your Trail Jacket is waiting in your basket.</p>
              <a id="cta" style="display:inline-block;margin-top:14px;background:#0b5cd5;color:#fff;padding:14px 20px;border-radius:10px;text-decoration:none">Back to my basket</a></div></body></html>`);
        },
        after: (r) => r.page.setViewportSize({ width: 1600, height: 790 }),
        phrases: [{ say: t({ en: 'And the e-mail she gets, on her phone.', es: 'Y el correo que recibe, en su móvil.' }), do: (r) => r.point(r.page.locator('#cta')) }],
    },
];
