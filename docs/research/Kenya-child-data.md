# Kenya child data protection for a platform serving ages 13–19

**Research date:** 2026-12-14  
**Scope:** General online platform; sector-specific rules may add obligations.

## Age boundary

Kenya’s Children Act defines a child as a person who has not attained 18. For a 13–19 platform, the relevant split is therefore:

- **13–17:** children for purposes of Kenya’s child-data safeguards.
- **18–19:** adults; the general Data Protection Act still applies, but the child-specific rules below no longer apply on age alone.

The law does not create separate statutory thresholds for 13–15 and 16–17. A platform may use narrower age bands for developmentally suitable experiences, but those bands are product choices, not Kenya’s legal definition of a child. [Children Act, 2022, section 2](https://new.kenyalaw.org/akn/ke/act/2022/29/eng@2022-12-31)

## Main legal requirements for users under 18

1. **Parental or guardian consent and the child’s best interests.** Data Protection Act (DPA) section 33 says a controller or processor must not process personal data relating to a child unless consent is given by the child’s parent or guardian and processing protects and advances the child’s rights and best interests.
2. **Age-verification and consent mechanisms.** Section 33 requires appropriate mechanisms for age verification and consent. It says the choice of mechanism should account for available technology, processing volume, the proportion of data likely to relate to children, possible harm, and other factors specified by the Data Commissioner. This makes the mechanism risk- and context-dependent; it does not prescribe one universal ID check.
3. **Data-protection principles apply to every age.** DPA section 25 requires lawful, fair, transparent, purpose-specific processing and data that is adequate, relevant, and limited to what is necessary. The Data Protection (General) Regulations explain minimisation as avoiding unnecessary processing, limiting collection to what is needed, pseudonymising where possible, and deleting or anonymising data when it is no longer needed.
4. **Special rules around children’s rights and marketing.** Regulation 13 of the General Regulations requires appropriate identification when someone exercises a child’s data rights on the child’s behalf, requires informing the parent or guardian of inherent processing risks and safeguards, and prohibits profiling a child in relation to direct marketing.
5. **The Children Act reinforces privacy and cross-references the DPA.** Section 27 protects children from arbitrary or unlawful interference with privacy and says their personal data must be processed in accordance with the DPA. [DPA, sections 25 and 33](https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31) · [Data Protection (General) Regulations, 2021, regulation 13](https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31) · [Children Act, 2022, section 27](https://new.kenyalaw.org/akn/ke/act/2022/29/eng@2022-12-31)

The ODPC’s 2025 Guidance Note says parental/guardian consent should be obtained when processing children’s data. Where another lawful basis applies, it describes that consent primarily as fulfilling the notification obligation rather than replacing the other lawful basis. In practice, document both the applicable lawful basis and the guardian-consent step described by the ODPC. Section 33 contains a narrow exception for services exclusively providing counselling or child-protection services; do not assume an ordinary social or community platform qualifies. [ODPC Guidance Note for Processing Children’s Data (2025)](https://www.odpc.go.ke/wp-content/uploads/2025/11/ODPC-%E2%80%93-Guidance-Note-for-Processing-Childrens-Data.pdf)

A November 2026 KICTANet policy brief characterizes the ODPC guidance’s recommendation for parental consent to create children’s social-media accounts as a recommendation not yet translated into a separate binding account-creation rule. This is a secondary policy analysis, not a legal ruling. It does not displace section 33’s statutory requirement when a platform processes a child’s personal data. Treat the account-creation recommendation and the Act’s processing requirements as distinct questions, and get Kenyan legal advice on the consent design for the specific service. [KICTANet policy brief (November 2026)](https://www.kictanet.or.ke/wp-content/uploads/2026/12/KICTANet_Age-Verification-Parental-Consent-Kenya_Policy-Brief_Nov-2026.pdf)

## What age-appropriate data collection means in practice

The ODPC guidance describes age-appropriate protection as limiting collection to what a stated purpose needs, explaining collection and use to children and their parents or guardians, and using privacy-protective defaults. It gives the example that a children’s learning platform may use a unique identifier instead of a child’s full name. Age-appropriate collection is therefore about **which data is collected, when, why, how much, and what protections apply**—not merely putting an age question on a sign-up form.

For a platform serving 13–19-year-olds:

- **Identify the age group early, with proportionate assurance.** The ODPC lists date-of-birth entry, identity documents, age gates, and secure third-party checks as examples. It says age checks should be proportionate, privacy-preserving, and data-minimising; more certainty may be warranted as processing risk rises, and age verification alone does not prevent online harm. Prefer the least intrusive method adequate for the risk. Do not retain identity-document images if recording a verified result or age band is sufficient.
- **Collect fields only when each feature needs them.** Write down the purpose for each field and whether the feature can work without it. Avoid collecting exact birth date, precise location, contact lists, school, biometrics, or detailed behavioural profiles by default. For age gating, consider storing only an age band or eligibility state rather than a full birth date, unless there is a documented need to keep the date.
- **Separate child and adult flows.** Apply the under-18 safeguards to ages 13–17. For 18–19-year-olds, use the ordinary adult privacy flow. If using sub-bands such as 13–15 and 16–17 for usability or safety settings, state that these are design choices and test that teens can understand them.
- **Make notices understandable to both audiences.** Explain to the teen and the parent/guardian what is collected, why, who receives it, how long it is kept, and how to exercise rights. Ask for consent for a specified purpose, preserve evidence of it, and do not silently reuse data for a new purpose.
- **Use protective defaults and limit onward use.** For minors, default profiles and sharing to the most private appropriate setting, collect only data needed for the feature the user chooses, and provide usable privacy controls. Do not profile children for direct marketing. Assess other analytics, personalisation, and recommendation uses separately for lawfulness, necessity, and the child’s best interests.
- **Review retention and risk before launch.** Set deletion periods, restrict staff access, and conduct a Data Protection Impact Assessment where processing is likely to create high risk. The ODPC guidance highlights DPIAs, privacy by design/default, data minimisation, and secure retention for children’s data.

These are implementation recommendations grounded in the DPA, General Regulations, and ODPC guidance; they are not a substitute for assessing the platform’s actual purposes, features, and risks.

## Sources

- [Data Protection Act, 2019 — Kenya Law](https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31)
- [Children Act, 2022 — Kenya Law](https://new.kenyalaw.org/akn/ke/act/2022/29/eng@2022-12-31)
- [Data Protection (General) Regulations, 2021 — Kenya Law](https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31)
- [ODPC Guidance Note for Processing Children’s Data, 2025](https://www.odpc.go.ke/wp-content/uploads/2025/11/ODPC-%E2%80%93-Guidance-Note-for-Processing-Childrens-Data.pdf)
- [KICTANet policy brief, November 2026](https://www.kictanet.or.ke/wp-content/uploads/2026/12/KICTANet_Age-Verification-Parental-Consent-Kenya_Policy-Brief_Nov-2026.pdf)
