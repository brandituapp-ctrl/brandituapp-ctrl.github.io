(() => {
  const form = document.querySelector('#signup-form');
  const plan = document.querySelector('#plan');
  const status = document.querySelector('#signup-status');

  document.querySelectorAll('[data-plan]').forEach((link) => {
    link.addEventListener('click', () => {
      plan.value = link.dataset.plan;
      status.textContent = '';
    });
  });

  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const selectedPlan = plan.value;
    const planLabel = plan.selectedOptions[0].textContent;
    form.reset();
    plan.value = selectedPlan;
    status.textContent = `Preview complete for ${planLabel}. Nothing was sent or charged.`;
  });
  document.querySelector('#preview-submit').disabled = false;
})();
