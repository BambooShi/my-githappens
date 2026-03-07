Added all the user stories listed below to the Backlog tab in JIRA.

User stories:

**Registration**
1. As a new user, I want to be able to register myself as a specific role (Patient, Nurse, Doctor) during registration so I can see relevant tools after login
    
    **Acceptance Criteria:**

    - The registration page must include a “Role” selection dropdown or toggle between ‘Nurse’, ‘Patient’, ‘Doctor’

    - Upon successful registration and login, the user is redirected to the dashboard specific to their role


2. As a doctor, I want to be able to log into my doctor account to access assigned patient information
    
    **Acceptance Criteria:**

    - Login credentials must match and authenticate against database

    - Upon login, the landing page is dashboard for doctor

    - The dashboard only displays patients assigned to the doctor

    - Can view details (like medical record) about a specific patient (that was assigned to them)



3. As a nurse, I want to be able to log into my nurse account and assign queued patients to available doctors

    **Acceptance Criteria:**

    - Login credentials must match and authenticate against the database

    - The dashboard displays a “patient queue” list

    -  The nurse can assign patients under the “patient queue” to doctors

    - Once the patient is assigned, the patient moves from “unassigned” to specific doctor’s list

4. As a patient, I want to be able to check my assigned status in my patient account

    **Acceptance Criteria:**

    - Login credentials must successfully authenticate against the database

    - The dashboard should clearly display a status banner (e.g. “waiting for assignment”, “assigned”, “in progress”, “discharged”)

    - If assigned, the name of the assigned doctor and nurse is visible

    - Updates on the staff side are reflected on the patient’s side with minimal delay (in real-time or upon refresh)

5. As a user, I want to be able to reset my password so I can keep my account in the case of forgetting my credentials (extra)
    
    **Acceptance Criteria:**

    - The login screen has a “Forget Password” button/link/option

    - Entering a registered email address triggers a reset email with token

    -  The “Forget Password” option allows the user to redefine a new password meeting security complexity requirements

    - The old password is no longer valid once the reset is confirmed

6. As a nurse, I want to be able to register new patient accounts for any new patients who is unfamiliar/uncomfortable setting up their own account by themselves
    
    **Acceptance Criteria:**

    - The nurse dashboard includes a “Register New Patient” button

    - The nurse can input patient details (Name, DOB, Health Card information) on behalf of the patient.

    - The system sends an account activation email to the patient

    - The new patient account is active upon confirmation of the activation email and is added to hospital queue

**Voice-to-Text**

7. As a doctor, I want to fill out my post-examination notes using voice-to-text so I can spend less time looking at my screen

    **Acceptance Criteria:**

    - The text input areas that support voice-to-text feature have a visible microphone icon.

    - Clicking the icon requests microphone permission (if not already granted) and begins recording.

    - Speech is converted to text in real-time within the input field.

    - Clicking the icon again stops recording.

8. As a nurse, I want to fill out patient examination forms (e.g. "Blood pressure 120 over 80") during examination so I can finish the entire examination at once without recording down the information received from testing
    
    **Acceptance Criteria:**

    - The system is able to parse numerical data correctly

    - There is a visible microphone icon beside the text input area / digital form

    - Clicking the microphone icon requests microphone permission and begins recording

    - Clicking on the icon again stops recording

    - Additional: Maybe incorporate keyword voice commands, like instead of manually clicking on the icon to stop recording, the nurse can say a keyword to stop recording.

9. As a patient, I want to describe my symptoms using voice-to-text because typing and/or writing is difficult when I feel unwell

    **Acceptance Criteria:**

    - The text field for symptom description has an accessible microphone button

    - Speech is converted to text in real-time within the input field

    - Additional: If there were timeout issues, allow the patient to click on the button again to add onto what they’ve already inputted previously.

10. As a user, I want to be able to view the transcription of my speech so I can verify and update any inaccurate points after saving the note
    
    **Acceptance Criteria:**

    - Transcribed text is displayed in an editable text box 

    - The user can manually type into the text box to correct errors before saving

11. As a doctor, I want the voice-to-text to recognize medical terminology so I don't have to manually correct technical spellings (extra)
    
    **Acceptance Criteria:**

    - The speech engine correctly spells complex medical terms (e.g. “Appendicitis”, “Hydrochlorothiazide”) without phonetic errors

**OCR & Document Upload**

12. As a patient, I want to take a photo of my physical insurance card and other personal documents so my profile can be auto-populated
    
    **Acceptance Criteria:**

    - Users can upload an image file

    - Extracted data using OCR populates the corresponding fields automatically

13. As a nurse, I want to scan a handwritten form so the form is instantly digitized and stored in the hospital's database for future references
    
    **Acceptance Criteria:**

    - The OCR engine extracts all information and stores the information in proper text fields (relating to the document of choice)

    - Any miscellaneous information that couldn’t be categorized will be stored in another text field labelled “Additional” or “Extra”

14. As a user, I want to see which fields were autofilled by the OCR so I can double-check the fields for any errors
    
    **Acceptance Criteria:**

    - Fields populated by OCR are visually distinct

    - User can click into those fields to edit them if any mistakes were made and/or additional inputs are required.

    - User is unable to submit until the user reviews the auto-filled data

**Role-Specific Workflows**

15. As a doctor, I want to view a list of all patients assigned to me today so I can prioritize the urgent cases
    
    **Acceptance Criteria:**

    - The list view is sorted by “Time of Assignment” unless urgent patients flagged by the nurse

    - The list displays Patient Name, Complaint, Wait Time

16. As a doctor, I want to mark reviewed patients as "Completed" and move the patients (either to the bottom of the list or to a different “Completed” list) so I can declutter the list of patients I still need to attend to.
    
    **Acceptance Criteria:**

    - There is a button labelled “Discharge” or “Complete Visit” in the patient profile (that the patient cannot click on/access)

    - Clicking that button changes the patient status to “Completed” in the database

    - The patient is removed from the doctor’s “Active” list to “History”

17. As a nurse, I want to flag patients for urgency if the patient's condition is severe so the doctor can be informed of urgent cases
    
    **Acceptance Criteria:**

    - The nurse triage view includes a priority toggle (Low, Medium, High/Critical)

    - Marking the patient as “High” places an indicator on the Doctor’s dashboard

    - High-priority patients move to the top of the sorting order

18. As a patient, I want to view my past medical history and notes from my doctor so I am better informed and understand my treatment plan
    
    **Acceptance Criteria:**

    - The patient dashboard includes a “History” tab

    - Past visits are listed chronologically

    - Clicking a past visit displays the doctor’s summary notes (Read-Only)

19. As a nurse, I want to be able to create a To-Do list of patient tasks (like administering medications) so I don't miss any task during my shift

    **Acceptance Criteria:**

    - The UI provides a “Task List” sidebar 

    - Tasks can be linked to specific patients (e.g. “Bed 4: Give Insulin”)

    - Checking a box visually strikes through the task or moves it to a separate “Completed” list

    - The list persists even upon page refresh

**Other**

20. As a user, I want a "Clear all" button beside each field that can be autopopulated by voice-to-text so I can start a new voice diction if I made a mistake previously

    **Acceptance Criteria:**

    - A “Clear” button is by each text field, upon clicking, a confirmation pop-up will occur

    - Clicking ‘yes’ will remove all the text within the specific text field only

21. As a user, I want a "Dark Mode" option for the interface to reduce eye strain when accessing the application in an environment with limited light

    **Acceptance Criteria:**

    - The settings menu includes a “Theme” toggle

    - Switching to Dark Mode changes the color palette and persists across all screens

22. As a user, I want to be able to upload different file types using OCR.

    **Acceptance Criteria:**

    - Able to support PDF, png, jpg file types

    - Can receive transcribed data from those data types

22. As a patient, I want a visually pleasing dashboard when I try to access different features.

    **Acceptance Criteria:**

    - Dashboard is uniformed against the nurse and doctor dashboard

23. As a nurse, I want to be able to view the recent patient intakes to be able to understand their intake progress.

    **Acceptance Criteria:**

    - Each row of the recent intake table should contain patient name, intake format (i.e. handwritten intake, voice transcribe, …) and intake status.

    - Each row should have a button for viewing the intake in more details when clicked.

24. As a logged in user, I want to view my profile by clicking into my profile page/setting to view and change my personal information.

    **Acceptance Criteria:**

   - The logged-in user should be able to access their profile page and settings by clicking on the profile picture in the top right corner.

   - The user should be able to view their personal informations and modify them as needed inside the profile page.

25. As a user, I want to have access to a dropdown from clicking on settings so that I can customize my app experience and logout.

    **Acceptance Criteria:**

    - The user should be able to access a settings page, with different settings, such as volume, font size, language, etc.

    - Settings may or may not be functional. 

    - UI must exist

    - The user should be able to log out

26. As a doctor, I want to be able to check in and change my availability so that the nurses can better assign patients based on my availability.

26. As a nurse, I want to be able to view doctor availability visually in the Daily Queue tab to be able to better assign patients.

    **Acceptance Criteria:**

    - In the doctor’s dashboard, the doctor should have a place to change their availability between available, on break, busy or offline.

    - Each day, if the doctor is in office, they should be able to check in for a doctor availability record to be created

    - There could also be system managed availability change

    - For example, when the load (i.e. # of patients they need to see) is over a certain limit,  system should be able to set availability to busy

    - The nurse should be able to view the doctor’s availability for doctors in the office today.

27. As a nurse, I want to be able to take notes while triaging a patient so the notes can be sent to the doctor for better diagnoses.

    **Acceptance Criteria:**

    - In nurse’s UI, there should be a location to change a patient’s status to “in triage” in Daily Queue tab

    - The nurse should have the Scribe Hub UI available for note-taking.

    - The completed triage note should be sent to the doctor assigned to this patient.

    - The doctor should be able to view the notes when starting their session with this patient.

