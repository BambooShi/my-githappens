**Release Plan**

### **Release Name:**  Sprint 4 Release 

### **Release Objectives**

Detail the primary goals for the sprint 4 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).

#### **Specific Goals**

* Implement the Nurse Triage feature by the end of Sprint 4 that allows nurses to perform initial checkups and record the patient's condition, ensuring 100% of new daily entries are triagable within the nurse interface.  
* Implement User Setting Persistence across the application so that 100% of user accessibility preferences (e.g., font size, high contrast mode, etc.) remain consistent across sessions.  
* Implement assignment of voice notes to patients in Nurse Triage and Doctor Assessments  
* Implement ID upload for new patients to autofill profile information  
* After OCR upload, provided autocomplete suggestions when confirming fields  
* Nurses can search and view previous OCR document uploads  
* Implement the integration of prescriptions during doctors’ patient assessments  
* Fix minor bugs in the UI

#### **Metrics for Measurement**

Dashboard UI:

* Consistent UI elements & style throughout all 3 dashboards

Nurse Triage feature:

* All daily entries must have the nurse triage start button to allow the nurse to record triage session information  
* The nurse assigning the ESI level in the triage form should automatically change the priority level of the entry appropriately to reflect the ESI level  
* Only the patient’s assigned doctor can view the patient’s correct triage note during diagnose session

Setting Persistence

* The time (in milliseconds) it takes for the UI settings to apply after a page refresh should be minimal/trivial  
* No setting should be lost in between user login sessions  
* The correct user preferences should be automatically applied upon logging in

OCR Autocomplete Suggestions:

* When editing fields provided by OCR, provide suggestions that can autocomplete by pressing tab

View previous document uploads:

* Nurses can search for documents by patients  
* Nurses can see list of documents  
* Nurses can view details of documents

Assignment of Voice Notes:

* Doctors should be able to select patients assigned to them with open assessments  
* Doctors should be able to select fields of the assessment to attach voice note to  
* Doctors should be able to save the voice note to the selected field  
* Nurses should be able to select patients checked into the daily queue  
* Nurses should be able to select fields of triage notes to attach voice note to  
* Nurses should be able to save the voice note to the selected triage field

New Patient ID Upload:

* New patients should have a document upload dialogue when visiting their profile  
* Uploading an ID should use OCR to extract and categorize text to profile fields  
* Patients can apply the extracted text to complete their profile

Doctor Prescribe during Assessments

- During patient assessments, doctors prescriptions will be stored in the database and can be viewed during and after assessments via the daily queue and patient archive  
- Doctors can add and remove prescriptions during active assessments as needed, these changes will be reflected in the database once the assessment is saved or the patient is discharged

### **Release Scope**

Outline what is included in and excluded from the release, detailing key features or improvements, bug fixes, non-functional requirements, etc.

#### **Included Features**

* Dashboard UI:   
  * Visually appealing & consistent interface for a better user experience  
  * Users have restricted access to dashboards not associated with their role  
* Nurse Features:  
  * Nurse daily entry triage feature \- including daily entry “triage start” button, triage form, and doctor view of the triage note  
* Setting persistence for accessibility settings (and marking any settings as in development if not yet implemented)  
* Assignment of Voice Notes  
* New Patient ID Upload  
* Nurse view previous records  
* OCR autocomplete suggestions  
* Doctor Prescribe during Assessments  
  * Doctors can prescribe medications to patients during assessments, reflected in the database as well


#### **Excluded Features**

* OCR and Voice transcription settings  
  * Reason: does not seem to add much usability to the app. The average user will not have the incentive to use them. The default setting for each is good enough for the app

Reasons for all: not enough time to implement, or deemed unimportant for the final version

#### **Bug Fixes**

#### List major bug fixes included in the release.

* Separated nurse left bar components after patient registration bug fix  
* Removed unused UI components such as non-functional buttons & empty routes

#### **Non-Functional Requirements Focus**

* Reliability \- especially on the transfer of information between different user roles  
* Maintainability  
* Accessability

#### 

#### **Dependencies and Limitations**

* As per the founder's request, all models for OCR and Voice transcribe must be local, causing the usage of large models that may cause high CPU and memory usage  
* Autofill confirmation depends on document upload  
  * OCR accuracy results are dependent on the OCR library used  
* Voice-To-Text  
  * Requires faster-whisper and pydub libraries to be installed  
  * Utilizes server CPU for processing; the effectiveness of transcription may differ from device to device  
* JS cookies for authentication for the frontend

### **Detailed Instruction \- Steps to Carry Out the Deployment**

* Follow the setup instructions in the README file


**PIV (Post Implementation Verification) Instruction**

* Test the upload file for the OCR feature and ensure a valid feedback is received  
* Test the voice-to-text feature from the voice scribe page and any form that allows voice input. Ensure sentences are transcribed to text and are editable post-recording  
* Verify all UI buttons are functioning/route to correct routes  
* Verify all backend requests return correct data displayed on the frontend

**Post Deployment Monitoring**

* Run unit tests after deployment  
* Monitor user feedback on UI and its usability

**Roll Back Strategy**

* Jump back to the previous release as a fallback option

