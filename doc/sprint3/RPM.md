# **Release Plan**

### **Release Name:**  Sprint 3 Release 

## **Release Objectives**

Detail the primary goals for the sprint 3 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).

### **Specific Goals**

* Finish OCR connection to the database and visual cue for nurse to auto-validate fields  
* Implement specific dashboard/interface functionalities for nurse and doctor UI  
* Homepage button linking to voice   
* Night mode fix  
* Allow Doctors, Nurses, and Patients to input text through speech  
* Improve Voice-To-Text recognition of medical terms/drug names/numerical values  
* Set up settings, profile, and logout for all users  
* Set up Patient View of Medical History / Past visits

### **Metrics for Measurement**

Login UI & functionality: 

* Toggle & Untoggle Night Mode  
* Nurse can register a patient via the Nurse Register Patient Page

Dashboard UI:

* Toggle & Untoggle Night Mode  
* Consistent UI elements & style throughout all 3 dashboards

OCR doc upload component:

* Nurse document upload  
* Autofill populated boxes that are user editable and has visual cues for nurse to review before saving  
* NUrse can select from available patients to save records to, and saves to database

Voice-To-Text:

* Text fields in Doctor, Nurse, and Patient pages can be completed using speech  
* Accurate transcription of medical terms/numeral parsing

Nurse Recent Intake Table

* Clean display of the top three most recently checked-in patients  
* The nurse can view the patient by clicking the “view” button, which brings them to the specific daily queue entry  
* Each row should display the patient name, check-in time, priority, and current status

Doctor Availability Management

* Easy to utilize UI in the doctor’s Availability tab for doctors to check in, create their own availability record, and manage their own availability  
* A doctor should be able to easily toggle their current status between: Online, Offline, On Break, or Busy  
* System should automatically adjust a doctor’s status based on their current patient load  
* The nurse can view the explicit doctor availability status in the doctor assignment dropdown in the daily queue

Settings and Profiles

* Each user should be able to access settings, profile, and the logout button through the dropdown that appears by clicking on the top right avatar  
* Each user should have access to a well-organized setting  
* The setting should contain accessibility and personal customization functionalities, such as font size, app language, OCR, and voice transcription settings  
* Each user should have access to a clean and comprehensive profile page, displaying their important information and fields  
* User can edit their profile for a few of the fields and be able to save their changes permanently

Patient Medical History

* Patients can view their previous treatment plans and visits

Doctor Patient Session

* Doctors can record and save session information with voice scribe functionality  
* Intuitive and responsive UI  
* Session data is saved to the data upon discharge or save session action

Doctor Archive

* Doctors can view past session information in the Archive Page

## **Release Scope**

Outline what is included in and excluded from the release, detailing key features or improvements, bug fixes, non-functional requirements, etc.

### **Included Features**

* Dashboard UI:   
  * Visually appealing & consistent interface for a better user experience  
  * Users have restricted access to dashboards not associated with their role  
* OCR document scan functionality \- Mandates verification of text and saves to the backend. Handle PDF files,   
  * Key feature: Pop-up of sectioned auto-filled data that the user can review and edit. The nurse is forced to review and select the patient before saving to the backend  
* Recent Intake Table \- display the top three most recently checked-in patients and their information and status  
* Nurse's to-do list mandatory field  
  * now only the Task Description field is mandatory, with a proper error message if not filled in. All other fields are optional.  
* Doctor status is displayed in the nurse’s daily queue  
  * A nurse can now view all doctors’ status for those who are in the office today through the assignment dropdown in the daily queue.   
* Doctor availability  
  * Visually appealing and easy to use, the Availability tab in the doctor’s UI  
  * Allow doctors to check in for the day to create their own availability record for the nurse to better assign patients  
  * Availability management functionalities for the doctor  
* Settings and Profiles  
  * Dropdown when clicked on the top right avatar  
  * Settings (partially functional without being saved permanently for a user) containing accessibility settings, OCR settings, and voice transcription settings  
  * Profile page for patient, nurse, and doctor  
  * Doctors and nurses can now also create their own profiles  
* Voice-To-Text  
  * Patients, Nurses, and Doctors have VTT as input options to relevant text fields  
  * Capable of transcribing medical terms/drug names/numeric values  
* Doctor Daily Queue  
  * Doctors can view patients who have been assigned to them by nurses in the daily queue page  
* Doctor Patient Session  
  * Doctors can begin consultation sessions with patients who have been assigned to them via their daily queue or dashboard  
  * Once saved or discharged by the doctor, patient consultation data is saved in the database for later viewing  
* Doctor Patient Session Archive  
  * Doctors can view past patient consultation session information in the Archive page  
* Patient Check-In  
  * Patients can check themselves in using their dashboard page  
* Patient Voice-to-Text  
  * Patients can use the voice scribe to record their reason for visiting  
* Patient Session History  
  * Patients can view their past appointments  
* Nurse & Doctor Patient Page  
  * Nurses and Doctors can view all patients in the database in a concise table  
  * Nurses and Doctors can view and edit patient profiles upon navigating the table  
  * Nurses can register new patients via the ‘register new patient’ button


### **Excluded Features**

* Nurse triaging functionality  
* Setting persistence  
* OCR auto-suggest  
* Patient profile auto-populate  
* Real-time transcription  
* The nurse views patient records   
  * Patients view their records

Reasons for all (excl. real-time transcription): not enough time to implement

Real-time transcription: not possible while maintaining a reasonable quality of transcription

### **Bug Fixes**

#### List major bug fixes included in the release.

* Nurse to-do list mandatory field  
* Nurse-created patient profile incorrect name  
* Doctor UI wait time visual bug  
* Patient Profile bugs like being able to create a birthday after the current date  
* Night Mode visual bug fixes  
* Fixed the token sustainability issue

### **Non-Functional Requirements**

* Reliability: Prioritization of   
* Maintainability  
* Accessibility

#### 

### **Dependencies and Limitations**

* Autofill confirmation depends on document upload  
  * OCR accuracy results are dependent on the OCR library used  
* Voice-To-Text  
  * Requires faster-whisper and pydub libraries to be installed  
  * Utilizes server CPU for processing; the effectiveness of transcription may differ from device to device  
* JS cookies for authentication for the frontend


## **Detailed Instruction \- Steps to Carry Out the Deployment**

* Follow the setup instructions in the README file


**PIV (Post Implementation Verification) Instruction**

* Test upload file for the OCR feature and ensure a valid feedback is received  
* Test the voice-to-text feature from the Doctor’s voice scribe page. Ensure sentences are transcribed to text, and are editable post-recording

**Post Deployment Monitoring**

* Run unit tests after deployment  
* Monitor user feedback on UI and its usability

**Roll Back Strategy**

* Jump back to the previous release as a fallback option

