import { sources, bLabel } from './data.js?v=7e';
export const safety = (includeLabel=true) => `
        <details class="notes"><summary>Safety notes</summary>
          <p>This planner records a reported routine. Review it with a clinician, especially if taking prescription medication or experiencing adverse symptoms.</p>
          <p class="warning">The reported 5,000 IU daily vitamin D3 exceeds the adult upper intake limit of 4,000 IU. <a href="${sources.d3Limit}">NIH vitamin D guidance</a></p>
          <p>One B-complex capsule corresponds to 10 mg B6 on the published label. Review total B6 from diet and other supplements against the EFSA adult upper limit of 12 mg/day. <a href="${sources.b6Limit}">EFSA vitamin B6 review</a></p>
          <p>Combined caffeine and tyrosine use at these doses is insufficiently studied. L-theanine does not cancel caffeine’s potential sleep effects. <a href="${sources.caffeine}">EFSA caffeine guidance</a></p>
          <p>The B capsule contributes another 10 mg magnesium, making 210 mg with the tablets. Check total intake from supplements and medicines against the adult 350 mg supplemental limit. <a href="https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/">NIH</a></p>
          <p>Review the high folate content with your clinician. The label uses dietary folate equivalents. Tell your lab about biotin before testing because some assays can be affected. <a href="https://ods.od.nih.gov/factsheets/Biotin-HealthProfessional/">NIH biotin</a></p>
          <p>Confirm the actual D3 + K2 bottle label. The published Nutricost combination lists D3 5,000 IU and MK-7 100 mcg per softgel. NOW lists 200 mg elemental magnesium per two tablets. <a href="${sources.d3Label}">Nutricost D3 + K2</a> · <a href="${sources.magLabel}">NOW magnesium label</a></p>
        </details>
        ${includeLabel?`<details class="notes">
          <summary>B-complex label</summary>
          <p>Amounts per one capsule, calculated as half the published two-capsule serving. Check your bottle if the label differs. <a href="${sources.bBrand}">Manufacturer</a> · <a href="${sources.bLabel}">Supplement Facts</a></p>
          <dl class="totals">${bLabel.map(([name, value, unit]) => `<div><dt>${name}</dt><dd>${value.toLocaleString('en-US')} ${unit}</dd></div>`).join('')}</dl>
        </details>`:''}
`;

export function review(medicine) {
  const warnings = [];
  if (medicine.trim())
    warnings.push(
      'Have a pharmacist review this medication with the full routine. This screen checks only a few medication names.',
    );
  if (/warfarin|coumadin|acenocoumarol|jantoven/i.test(medicine))
    warnings.push(
      'Vitamin K can affect anticoagulation. Review K2 with your prescriber before making changes. <a href="https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/">NIH</a>',
    );
  if (/cycline|floxacin|dronate/i.test(medicine))
    warnings.push(
      'Magnesium can affect absorption of some antibiotics and oral bisphosphonates. Ask a pharmacist about timing. <a href="https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/">NIH</a>',
    );
  if (/amphetamine|elvanse|vyvanse|adderall|methylphenidate|ritalin|concerta/i.test(medicine))
    warnings.push(
      'Review caffeine with your stimulant prescriber. Stimulants can raise heart rate and blood pressure. Discuss sleep changes too. <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=704e4378-ca83-445c-8b45-3cfa51c1ecad">Lisdexamfetamine label</a>',
    );
  return warnings.map((note) => `<p class="warning">${note}</p>`).join('');
}
