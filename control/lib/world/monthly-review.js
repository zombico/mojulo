// Synthetic monthly reports. Amounts in CAD. Contribution here excludes
// fixed costs and deducts overtime and the full cost of any intervention.
export const monthlyReview = {
  synthetic: true,
  metric: 'contribution',
  unit: 'CAD',
  reported: [20000, 18000, 'Management accounts · contribution after variable costs'],
  inputs: {
    orders: [1000, 1200, 'Sales · orders shipped'],
    price: [50, 50, 'Sales · CAD per order'],
    unitCost: [30, 32, 'Purchasing · CAD per order'],
    minutes: [12, 18, 'Warehouse · handling minutes per order'],
    staffed: [240, 240, 'Roster · regular hours available'],
    overtimeRate: [30, 30, 'Payroll · CAD per overtime hour'],
  },
  model: {
    initial: {
      extraHours: 0, shiftRate: 22, minutesSaved: 0, setupCost: 0,
      gross: 0, overtime: 0, contribution: 0,
    },
    next: {
      gross: ['*', 'orders', ['-', 'price', 'unitCost']],
      overtime: ['max', 0, ['-', ['/', ['*', 'orders', ['-', 'minutes', 'minutesSaved']], 60], ['+', 'staffed', 'extraHours']]],
      contribution: ['-', ['-', 'gross', ['*', 'overtime', 'overtimeRate']], ['+', ['*', 'extraHours', 'shiftRate'], 'setupCost']],
    },
    // The second transition reads gross and overtime from the first.
    steps: 2,
  },
  actions: {
    addShift: { extraHours: 80 },
    streamline: { minutesSaved: 3, setupCost: 900 },
  },
};
