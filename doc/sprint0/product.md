# Product Specification: OneClick-Med Scribe

## 1. Product Description
The **OneClick-Med Scribe** platform is an AI-powered digitization hub designed for the OneClick-Med SaaS hospital dashboard. Its primary purpose is to solve the "Paper-to-Digital" bottleneck in Nigerian healthcare. 

By utilizing **self-hosted Optical Character Recognition (OCR)** and **Speech-to-Text (STT)**, the application transforms physical, handwritten records and verbal clinical notes into structured digital data. Built with a "privacy first" architecture, it ensures that sensitive medical data never leaves a secure server environment, maintaining a closed-loop data cycle that eliminates exposure risks.

---

## 2. Target Users
* **Nurses:** The primary administrative users who manage patient intake, scan handwritten forms, and triage cases.
* **Doctors:** Clinical users who need to record detailed notes quickly, access patient history, and require tools to reduce fatigue from physical documentation.
* **Patients:** Individuals who want to manage their own records, upload identity/insurance documents, and view their treatment plans.

---

## 3. Rationale & Feature Prioritization

The prioritization strategy for OneClick-Med Scribe focuses on the core components of the platform(P1), followed by workflow optimizations (P2), and lastly extended features (P3).

### Priority 1: Must Have (Core Digitization)

These are foundational components required to transition from physical, paper-based workflows to a digital environment. Without these features, the application cannot fulfill its primary objective of digitizing historical records or reducing documentation burnout. We believe that these are the critical requirements for OneClick-Med Scribe to function as an MVP within a clincal setting.

* **Server-Hosted OCR Engine:** Convert scanned images/PDFs of handwritten forms into text without external APIs.
* **Form Auto-fill & Unmatched Data Relay:** Automatically map extracted text to dashboard fields and present unmatched text to the user for manual sorting.
* **Speech-to-Text (STT):** Enable hands-free note-taking across all dashboard entry fields.
* **Verification UI:** A clear interface for users to review, edit, and confirm AI-generated text before final database commitment, maintaining a "human-in-the-loop" workflow.
* **Secure Authentication:** Role-specific login (Doctor, Nurse, Patient) to ensure data segregation and privacy.

### Priority 2: Should Have (Workflow & UX)

These features represent the transition from a functional tool to a more capable platform ready for clinical workflow in a hospital setting. While not strictly required for the MVP, they help tailor OneClick-Med Scribe to be more effective for its intended use case. 

* **Medical Terminology Recognition:** Optimization of STT models to accurately transcribe technical medical jargon.
* **Nigeria-Specific Document Support:** Templates optimized for common Nigerian hospital forms and insurance cards, with the goal to transition to FHIR standard.
* **Urgency Flagging:** Nurse triage system to highlight severe cases for doctors.
*  **Task Management:** Internal "To-Do" lists for nurses to track medication administration.

### Priority 3: Nice to Have (Extended Features)

These features are either categorized as stretch goals that are not prioritized due to either their significant developmental complexity or limited relevance to core functionality. 

* **Diagnostic LLM Assistant:** A specialized, server-side Large Language Model to assist doctors with potential diagnoses. Though a powerful feature, may be out of scope for initial phases due to the technical complexity of local model fine-tuning and the specialized compute resources required.
* **Prescription Gallery:** A patient-facing view to track historical prescription photos.
* **Dark Mode:** Interface option to reduce eye strain in low-light environments.
---

## 4. Market Sizing & Research Insights

### Market Analysis
* **Total Addressable Market:** Nigeria contains over **40,000 registered health facilities** (Federal Ministry of Health and Social Welfare, 2024). 
* **Paper Gap:** While digital adoption is rising, EMR (Electronic Medical Record) usage in Nigeria is estimated at only **18%**, leaving a massive void where paper remains the primary record-keeping method (Bolatito & Togunwa, 2024).

### User Research Insights
* **Workforce Strain:** The doctor-to-patient ratio in Nigeria is approximately **1:9,000** (WHO recommends **1:1000**). This extreme workload validates mentions of "hand fatigue" in doctors brought up during our team's meetings with OneClick-Med CEO Reagan, along with the urgent need for voice-enabled documentation (Bolatito & Togunwa, 2024; Kumar & Pal, 2018).
*  **Privacy Mandates:** The **Nigeria Data Protection Act (NDPA) 2023** strictly regulates sensitive personal data. Local processing is necessary, not preferential (Osundolire & Bashir, 2023).
* **FHIR Transition:** The market in Nigeria is slowly moving toward the **FHIR medical standard**. This product acts as the translation layer, turning messy handwriting into FHIR-compliant digital entries (Chukwu, et al., 2022).
---
## 5. References

Bolatito B., Togunwa T. (2024). Barriers to the Adoption of Electronic Health Records in Nigerian Healthcare Systems:  Analysing Infrastructure, Training and Policy Challenges. Glob J Med Stud. 2024;4:34-41. doi: 10.25259/GJMS_1_2025

Chukwu, E., Garg, L., Obande-Ogbuinya, N., & Chattu, V. K. (2022). Standardizing Primary Health Care Referral Data Sets in Nigeria: Practitioners' Survey, Form Reviews, and Profiling of Fast Healthcare Interoperability Resources (FHIR). _JMIR formative research_, _6_(7), e28510. https://doi.org/10.2196/28510

Federal Ministry of Health & Social Welfare (2024). State of Health of the Nation Report 2024. 
https://fmohconnect.gov.ng/wp-content/uploads/2025/05/The-State-of-Health-of-the-Nation-Report-2024.pdf

Kumar, R., & Pal, R. (2018). India achieves WHO recommended doctor population ratio: A call for paradigm shift in public 	    health discourse!. _Journal of family medicine and primary care_, _7_(5), 841–844. https://doi.org/10.4103/jfmpc.jfmpc_218_18

Osundolire, O., & Bashir, T. (2023). Nigeria Data Protection Act: What individuals, businesses and organizations should know.  _Banwo & Ighodalo_. https://www.banwo-ighodalo.com/grey-matter/nigeria-data-protection-act-what-individuals-businesses-and-organizations-should-know/
