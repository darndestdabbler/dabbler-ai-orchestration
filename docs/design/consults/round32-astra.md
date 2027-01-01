## Most likely causes, in order

**My leading suspicion is that Dabbler makes him manage the writing process when he wants to be writing.** But the engine differences are substantial enough that I would not diagnose the problem from the operator's records alone.

1. **The cost of starting and revising.** Outside Dabbler, he can describe an idea, read a draft, challenge a decision and ask for a rewrite. Inside, he must first specify the work in a plan section. If he reads the finished document and wants changes, he must plan another session. Design writing often discovers what the author wants to say. The framework asks him to specify it beforehand. **Confirmed if:** he spends appreciable attention preparing the plan, postpones revisions or takes the draft outside Dabbler to finish it.

2. **Copilot interrupts the work.** Repeated file-edit approvals could make even a straightforward writing session feel laborious. Unintended subagent use could add delay. Both would also help explain his broader dissatisfaction with UI sessions. **Confirmed if:** a walk through his actual session shows repeated permission prompts or unnecessary delegation.

3. **Nobody has told Dabbler how to help write a design.** The blog experience is evidence that a blank plan can leave the person responsible for directing the entire activity. A design author may want the AI to draw out the problem, challenge alternatives and identify unresolved decisions, rather than merely produce prose against instructions. **Confirmed if:** he has to invent the process, repeatedly redirect the author or supply structure that his outside workflow already provides.

4. **Waiting for checks that cannot affect the result.** The unnecessary suite runs are established. Their cost on his .NET applications is not. **Confirmed as a significant cause if:** his session records show substantial waiting for unrelated suites after the document is ready.

5. **Review and closing overhead.** Possible, but the operator's records make review a poor first suspect. Most document reviews finish in one round and catch genuine mistakes. **Confirmed if:** his reviews routinely delay completion or demand evidence of decisions made in conversation.

The 388-minute figure is not evidence that Dabbler takes hours to write a document. It includes people reading and thinking. Nor does the operator's 2.2-minute median establish that his colleague's experience is good.

## What to ask him

1. Can you show me the last design document you chose to write outside Dabbler, starting with what you had before you began?
2. Can we walk through the last one you tried inside Dabbler, on your machine, and identify where you first wished you were outside it?
3. What did you have to put in the plan that you would not otherwise have written?
4. When you read a first draft, what do you normally want to do next, and how do you do that outside Dabbler?
5. What, if anything, did Dabbler do better that you would miss?

During the walk, record prompts, delegation, time to first useful prose, suite and review waits, and what happens at revision. Distinguish time spent writing or deciding from time spent operating or waiting for Dabbler.

## What to change now

**Stop running suites that the changed documents demonstrably cannot affect.** This happened in 84% of the recorded document sessions. Base the decision on what changed and what the suite covers, not on a session label. Keep relevant checks, including documentation builds and executable examples. Run the suite when uncertain. This is one Dabbler applying the same rule to every change.

Also address the documented Copilot permission mismatch: allow the intended, bounded file-edit operations without repeated approval. Do not grant unrestricted command access. Verify the result on Copilot.

Neither change should be presented as having solved his writing complaint.

## What to hold until he answers

If starting is the problem, try **one worked design-document plan section** that he can reuse, with prompts for the problem, alternatives, decision and open questions. Let discovery be part of the stated work rather than requiring the decision upfront.

If revision is the problem, establish whether an existing in-session draft-and-feedback step meets his need before reconsidering any framework rule. The records show people already doing this.

If directing the author is the problem, write guidance for the specific activity where he got stuck. Add lifecycle stages or cards only as repeated experience establishes their need.

Hold changes to subagent use and review instructions until actual unwanted delegation or misplaced findings are established in his workflow.

## What not to build

- A document mode, abbreviated framework or review exemption.
- A five-phase design lifecycle copied from the blog.
- A blanket exemption for files with documentation extensions.
- A faster closing process offered as the answer to a frustrating writing process.

**The test of success is whether he chooses Dabbler for his next design document because it helps him reach a better design with less friction.**