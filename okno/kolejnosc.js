/** Od ostatnio używanego. */
export const poKolei = p => Object.values(p).sort((a, b) => b.zmieniono - a.zmieniono);
/** Na liście przypięte projekty są zawsze na górze. */
export const naListe = p => poKolei(p).sort((a, b) => !!b.przypiety - !!a.przypiety);
