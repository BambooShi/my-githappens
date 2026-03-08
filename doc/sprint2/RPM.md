# Release Plan

##  **Release Name:**  Sprint 2 Release 

##  **Release Objectives**

Detail the primary goals for the sprint 2 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).

### **Specific Goals**

- Finish login authentication for different roles (doctor, patient, nurse)  
  - Reset password   
- Finish OCR implementation \+ autofill for nurse document upload where nurse can verify auto-populated text fields before saving to a user’s profile in the database  
- Implement dashboards functions   
  - Nurse to-do lists  
  - Patient List for Doctors  
- UI components fix for home/dashboard pages for each user role (patient, doctor, nurse)  
  - Night mode  
  - Nurse Register Patient Page  
  - Unify components used & style  
- Initialize basic Voice-To-Text functionality  
  - Allow Doctors, Nurses, and Patients to input text through speech

###  **Metrics for Measurement**

- ### Login UI & functionality:   
  - Toggle & Untoggle Night Mode  
  - Nurse can register a patient via the Nurse Register Patient Page  
- ### Dashboard UI:  
  - Toggle & Untoggle Night Mode  
  - Consistent UI elements & style throughout all 3 dashboards  
- ### OCR doc upload component:  
  - Nurse document upload  
  - Autofill populated boxes that are user editable and has user review before saving  
- ### Baseline Voice-To-Text:  
  - Text fields in Doctor, Nurse, and Patient pages can be completed using speech  
  - Capable of transcribing natural language  
  - Accurate transcription of medical terms/numeral parsing is a bonus metric


# **Release Scope**

Outline what is included in and excluded from the release, detailing key features or improvements, bug fixes, non-functional requirements, etc.

## **Included Features**

- Login UI & functionality:  
- Registered users can change their password  
- Registration UI & functionality:  
  - Nurses can register new patient profiles  
- Dashboard UI:   
  - Visually appealing & consistent interface for a better user experience  
  - Users have restricted access to dashboards not associated with their role  
* OCR document scan functionality \- User (nurse or patient) has access to an upload drop-box to upload an image file or pdf and have it converted to text that they can review, and then save to their profile  
  * Handle pdf files  
  * Key feature: Pop-up of sectioned auto-filled data that user can review and edit  
* Nurse-specific feature:  
  * Document upload  
  * Autofill confirmation  
  * Todo list function (backend)  
  * Flag patients  
* Night Mode  
  * Users can toggle between light mode/night mode for dashboard & login UI  
* Baseline Voice-To-Text  
  * Natural language transcription of text fields in Doctor page  
  * Capable of transcribing natural language


### **Excluded Features**

- Functional UI components, database fetching for UI  
  * Not enough time for implementation in Sprint 2  
- Transcription of medical terms/numeral parsing  
  - Not enough time for implementation in Sprint 2  
- Voice-To-Text for Nurses and Patients  
  - Not enough time for implementation in Sprint 2  
- OCR Document scan connect to patient profile table in database  
  - Not enough time for implementation in Sprint 2

		

#### 

### **Bug Fixes**

#### List major bug fixes included in the release.

- No bug fixes included in this release

### **Non-Functional Requirements**

- Security – specific roles should only be able to access their specific dashboard

### **Dependencies and Limitations**

- Autofill confirmation depends on document upload  
- Voice-To-Text  
  - Requires faster-whisper and pydub libraries to be installed  
  - Utilizes server CPU for processing, effectiveness of transcription may differ from device to device  
- Js-cookies for authentication for frontend  
- Poppler had to be installed externally for windows system  
- (Pyspellchecker)

### **Detailed Instruction - Steps to Carry Out the Deployment**

- Allocate tasks to each team member using JIRA  
- Daily standup meetings  
- Additional communication between team members with shared tasks to minimize merge conflicts


# **PIV (Post Implementation Verification) Instruction**

- Test upload file for OCR feature and ensure a valid feedback is received  
- Test voice-to-text feature from Doctor’s voice scribe page. Ensure sentences are transcribed to text, and are editable post recording


# **Post Deployment Monitoring**

- Monitor user feedback on UI and its usability


# **Roll Back Strategy**

- Jump back to the previous release as a fallback option

