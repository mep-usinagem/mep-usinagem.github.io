// Endereço da API. Em localhost:3047 usa o simulador; em localhost:3048 e publicado, usa o Google.
window.MEP = { GAS: 'https://script.google.com/macros/s/AKfycbwoMWCpDDTHTXysfCuBmhtBPtT9ayf4o2S59I025S2eW7TzH8Sek8djKU0Uqb1oR0Ej2w/exec', LOCAL: /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port !== '3048' };
window.MEP.API = window.MEP.LOCAL ? '/api' : window.MEP.GAS;
