export const categories = ["Food", "Transport", "Stay", "Activities", "Other"];
export const maxExpenses = 250;
export const maxPeople = 12;

export const sampleTrip = {
  name: "Goa weekend",
  sample: true,
  people: [
    { id: "a", name: "Aarav" }, { id: "p", name: "Priya" },
    { id: "m", name: "Maya" }, { id: "r", name: "Rohan" },
  ],
  expenses: [
    { id: "1", title: "Beachside villa", amount: 640000, payer: "a", participants: ["a", "p", "m", "r"], category: "Stay" },
    { id: "2", title: "Airport cab", amount: 120000, payer: "p", participants: ["a", "p", "m", "r"], category: "Transport" },
    { id: "3", title: "Dinner at the beach", amount: 180000, payer: "m", participants: ["a", "p", "m"], category: "Food" },
    { id: "4", title: "Kayak rentals", amount: 100000, payer: "r", participants: ["p", "r"], category: "Activities" },
  ],
};

export const exampleNote = "I paid ₹1,200 for the airport cab for everyone. Priya paid ₹600 for lunch for just her and Maya.";

export function money(paise) {
  const digits = paise % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(paise / 100);
}

export function parseAmount(value) {
  if (typeof value !== "string") return null;
  const match = /^\s*(?:₹\s*)?(\d{1,6}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?\s*$/.exec(value);
  if (!match) return null;
  const paise = Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return paise > 0 && paise <= 99999999 ? paise : null;
}

export function validateExpense(draft, people) {
  const title = draft.title.trim();
  const amount = parseAmount(draft.amount);
  const participants = people.filter(person => draft.participants.includes(person.id)).map(person => person.id);
  if (!title || title.length > 80) return { error: "Enter an expense name of 1–80 characters." };
  if (!amount) return { error: "Enter an amount between ₹0.01 and ₹9,99,999.99." };
  if (!people.some(person => person.id === draft.payer)) return { error: "Choose who paid." };
  if (!participants.length) return { error: "Select at least one person for the split." };
  if (amount < participants.length) return { error: "There must be at least one paisa per person in the split." };
  if (!categories.includes(draft.category)) return { error: "Choose a category." };
  return { value: { title, amount, payer: draft.payer, participants, category: draft.category } };
}

export function expenseDraft(expense, people) {
  if (!expense) return { title: "", amount: "", payer: people[0]?.id || "", participants: people.map(({ id }) => id), category: "Other" };
  return { ...expense, amount: (expense.amount / 100).toFixed(2) };
}

export function getBalances(people, expenses) {
  const net = new Map(people.map(person => [person.id, 0]));
  for (const { amount, payer, participants } of expenses) {
    net.set(payer, net.get(payer) + amount);
    const share = Math.floor(amount / participants.length);
    const remainder = amount % participants.length;
    participants.forEach((id, index) => net.set(id, net.get(id) - share - Number(index < remainder)));
  }
  return people.map(person => ({ ...person, net: net.get(person.id) }));
}

export function getTransfers(balances) {
  const creditors = balances.filter(person => person.net > 0).map(person => ({ ...person })).sort((a, b) => b.net - a.net);
  const debtors = balances.filter(person => person.net < 0).map(person => ({ ...person })).sort((a, b) => a.net - b.net);
  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const from = debtors[i];
    const to = creditors[j];
    const amount = Math.min(-from.net, to.net);
    transfers.push({ from: from.id, to: to.id, amount });
    from.net += amount;
    to.net -= amount;
    if (!from.net) i++;
    if (!to.net) j++;
  }
  return transfers;
}
