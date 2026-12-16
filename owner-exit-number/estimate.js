(() => {
  const form = document.querySelector('#exit-form');
  const result = document.querySelector('#result');
  const estimate = document.querySelector('#estimate');
  const format = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  });

  form.addEventListener('input', () => {
    result.hidden = true;
    estimate.textContent = '';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const group = form.elements.vertical.value.split('|')[0];
    const sde = form.elements.sde.valueAsNumber;
    const recurring = form.elements.recurringPct.value;
    const absence = form.elements.absence.value;

    // Existing SSC exit calculator sale-value calculation.
    let lowMult = group === "A" ? 3.5 : group === "B" ? 2.75 : 2.0;
    let highMult = group === "A" ? 5.0 : group === "B" ? 4.0 : 3.0;

    if (recurring === "high") { lowMult += 0.4; highMult += 0.5; }
    if (recurring === "low")  { lowMult -= 0.3; highMult -= 0.4; }
    if (absence === "turnkey")   { lowMult += 0.3; highMult += 0.4; }
    if (absence === "dependent") { lowMult -= 0.4; highMult -= 0.5; }

    lowMult = Math.max(1.5, lowMult);
    highMult = Math.max(lowMult + 0.5, highMult);
    lowMult = Math.round(lowMult * 100) / 100;
    highMult = Math.round(highMult * 100) / 100;

    const valLow = Math.round((sde * lowMult) / 5000) * 5000;
    const valHigh = Math.round((sde * highMult) / 5000) * 5000;

    result.hidden = false;
    estimate.textContent = `${format.format(valLow)} – ${format.format(valHigh)}`;
    result.focus();
  });
  document.querySelector('#calculate').disabled = false;
})();
