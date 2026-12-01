# Jo Hoga Dekha Jayega

A single-user personal app for one person's money, body, routine, goals, reading and focus, with a fox avatar as its mascot.

## Time

**Day key**:
The calendar day a moment belongs to, in Asia/Karachi, where a day rolls over at 4 AM instead of midnight.
_Avoid_: date (when the 4 AM rule matters), today's date

**Week**:
Monday to Sunday by day key.

## Money

**Account**:
A real bank account whose balance the app tracks; ships with HBL (spending) and Meezan (savings).
_Avoid_: wallet, bank

**Opening balance**:
An account's balance on the date tracking started; every later balance is derived from it.

**Entry**:
One dated money movement on an account: an expense, income, transfer, adjustment, or loan movement.
_Avoid_: transaction, txn, record

**Expense**:
An entry that takes money out of an account under a category.

**Income**:
An entry that puts money into an account, such as salary.

**Transfer**:
An entry that moves money from one account to another; saving is a transfer from HBL to Meezan.
_Avoid_: saving (as an entry type)

**Balance override**:
Typing an account's real balance; the app records the difference as an adjustment entry so history still adds up.
_Avoid_: reconcile, correction

**Adjustment**:
The entry a balance override creates.

**Category**:
A label for expenses; can be added, renamed and hidden but never deleted.

**Recurring item**:
A template (name, amount, category, account, day of month) that posts one expense per month on its day.
_Avoid_: subscription, standing order

**Loan**:
Money lent to someone (owed to you) or borrowed from someone (you owe), tracked until settled by repayments.
_Avoid_: debt, receivable

**Repayment**:
A partial or full return of a loan, moving money back into or out of an account.

## Body

**Daily log**:
One day's water, steps, gym yes/no, meals and optional weight.
_Avoid_: entry (that word belongs to Money), check-in

**Gym week**:
A week with at least the target number of gym days (default 4).

**Gym streak**:
The number of consecutive finished gym weeks; the running week never breaks it.

**Accountability message**:
The copied text summarising one daily log for an accountability partner.

**Fast**:
One stretch of not eating, started and ended by the user, with a goal length.

## Routine

**Block**:
One timed slot of the daily routine, such as "Study" from 10:00 to 2:00 PM.

**Prayer tick**:
A separate tick for a prayer that sits inside a block.

**Full day**:
A day with every counted tick done; the gym block is not counted.

## Goals

**Goal**:
A titled plan, such as "Zero to Hero: AI Agent Security".

**Section**:
A named group of items inside a goal, such as a stage.

**Item**:
A numbered piece of work inside a section.

**Step**:
A tickable line under an item; progress counts ticked steps (or ticked items that have no steps).

## Other

**Reading entry**:
A book or podcast with start and end dates.

**Focus session**:
One countdown of a chosen length for deep work, which can be paused and is saved when it ends.
_Avoid_: pomodoro, time block

**The Fox**:
The user's 3D avatar, shown on its own screen and inside the fasting and focus rings.
