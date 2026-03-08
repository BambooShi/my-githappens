TEAM NAME: Git Happens

## Iteration 1 - Review & Retrospect

 * When: Sun. Mar 8, 2026  
 * Where: Online

## Process - Reflection

#### Decisions that turned out well

List process-related (i.e. team organization) decisions that, in retrospect, turned out to be successful.

 * 2 - 4 decisions.  
 * Ordered from most to least important.  
 * Explain why (i.e. give a supporting argument) you consider a decision to be successful.  
 * Feel free to refer/link to process artifact(s).

- Merging PRs earlier   
- Using Jira to distribute tasks; tasks were distributed evenly, ensuring all members contributed and were able to complete on time  
- Enabling the story point feature in Jira and assigning appropriate story points for each task & user stories. This allowed task assignment for each member to be easier and more appropriate, as each member now takes on a fairly similar amount of story points in this sprint  
- Splitting Model.py, Serializer.py, Views.py, and api.js into multiple files, each with its own responsibilities (i.e. nurse-specific, queue-specific, etc.). This avoids long files and allows for more modular and maintainable code

#### Decisions that did not turn out as well as we hoped

List process-related (i.e. team organization) decisions that, in retrospect, were not as successful as you thought they would be.

 * 2 - 4 decisions.  
 * Ordered from most to least important.  
 * Feel free to refer/link to process artifact(s).

- Did not take into account each member’s system differences (over Mac vs Windows) when setting up the OCR Library and dependency setup.  
- Merging feature branches was completed at the end, and faced several repeated merge conflicts during each merge  
- Did not coordinate task scope properly, causing overlap in details/functionalities between the doctor's patient list and the nurse's patient queue

#### Planned changes

List any process-related changes you are planning to make (if there are any)

 * Ordered from most to least important.  
 * Explain why you are making a change.

- Merge feature branches into develop and reviewing PRs as the feature branches are getting completed  
  - Avoid duplicate merge conflict issues  
- Create a greater degree of separation between the doctor's patient list and the nurse's patient queue (also to coordinate and clarify each member’s task scope before implementation to avoid such situations)  
- Take into account each member’s system differences when adding new dependencies

## Product - Review

#### Goals and/or tasks that were met/completed:

 * From most to least important.  
 * Refer/link to artifact(s) that show that a goal/task was met/completed.  
 * If a goal/task was not part of the original iteration plan, please mention it.

- Finish login authentication for different roles (doctor, patient, nurse)   
  - [KAN-86: User role Enforcements]([https://c01w26-project-githappens.atlassian.net/browse/KAN-86](https://c01w26-project-githappens.atlassian.net/browse/KAN-86))  
- User Reset password [KAN-25]([https://c01w26-project-githappens.atlassian.net/browse/KAN-25](https://c01w26-project-githappens.atlassian.net/browse/KAN-25))  
- Finish OCR implementation \+ autofill for nurse document upload where nurse can verify auto-populated text fields before saving to a user’s profile in the database  
  [KAN-69]([https://c01w26-project-githappens.atlassian.net/browse/KAN-69](https://c01w26-project-githappens.atlassian.net/browse/KAN-69))   
  [KAN-33]([https://c01w26-project-githappens.atlassian.net/browse/KAN-33](https://c01w26-project-githappens.atlassian.net/browse/KAN-33))  
  - Spell checks relevant to the medical field were also implemented   
- Implement dashboards functions   
  - Nurse to-do lists [KAN-85]([https://c01w26-project-githappens.atlassian.net/browse/KAN-85](https://c01w26-project-githappens.atlassian.net/browse/KAN-85))  
  - Nurse Patient Queue [KAN-88]([https://c01w26-project-githappens.atlassian.net/browse/KAN-88](https://c01w26-project-githappens.atlassian.net/browse/KAN-88))  
  - Patient List for Doctors [KAN-35]([https://c01w26-project-githappens.atlassian.net/browse/KAN-35](https://c01w26-project-githappens.atlassian.net/browse/KAN-35?atlOrigin=eyJpIjoiNWE1NjhkOGU0ODMzNGI3Y2FlOWQ4OWU1NGQzYjM3MjYiLCJwIjoiaiJ9))  
- UI components fix for home/dashboard pages for each user role (patient, doctor, nurse)  
  - Night mode [KAN-41]([https://c01w26-project-githappens.atlassian.net/browse/KAN-41](https://c01w26-project-githappens.atlassian.net/browse/KAN-41?atlOrigin=eyJpIjoiMmUxYTU5OTFiNTVjNDFiYWJhN2I2Yjg3NzIxOWI1N2UiLCJwIjoiaiJ9))  
  - Nurse Register Patient Page [KAN-26]([https://c01w26-project-githappens.atlassian.net/browse/KAN-26](https://c01w26-project-githappens.atlassian.net/browse/KAN-26?atlOrigin=eyJpIjoiOTI3NmM1MmJiZjcxNDA0NWIxMWMwZTQyNWRhMjhjN2QiLCJwIjoiaiJ9))   
  - Unify components used & style [KAN-71]([https://c01w26-project-githappens.atlassian.net/browse/KAN-71](https://c01w26-project-githappens.atlassian.net/browse/KAN-71?atlOrigin=eyJpIjoiZTY4M2U3OTBkZjU1NGQzYWI4ZTFiMjQxYmVkNDY5ZjEiLCJwIjoiaiJ9))  
- Initialize basic Voice-To-Text functionality  
  - Allow Doctors to input text through speech [KAN-72]([https://c01w26-project-githappens.atlassian.net/browse/KAN-72](https://c01w26-project-githappens.atlassian.net/browse/KAN-72))

#### Goals and/or tasks that were planned but not met/completed:

 * From most to least important.  
 * For each goal/task, explain why it was not met/completed.        
   e.g. Did you change your mind, or did you just not get to it yet?

- Saving OCR data to the database will be completed in the next sprint\!  
- Implementing voice-to-text into nurse and patient pages

The tasks listed above were not met due to time constraints. It would be better to leave it to the next sprint for more time to refine the details.

## Meeting Highlights

Going into the next iteration, our main insights are:

 * 2 - 4 items  
 * Short (no more than one short paragraph per item)  
 * High-level concepts that should guide your work for the next iteration.  
 * These concepts should help you decide on where to focus your efforts.  
 * Can be related to product and/or process  
.

- Continue implementing custom UI for additional pages and missing routes  
- Continue implementing functionality for hard-coded UI elements  
- Finalize database structure and integration for UI elements, OCR, and voice  
- Merge features into development soon after they are completed to avoid merge conflict backlogs

