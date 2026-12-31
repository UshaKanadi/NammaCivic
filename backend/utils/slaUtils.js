const SLA_DAYS = 15;

// Calculate complaint resolution deadline
const calculateSLADeadline = (startDate = new Date()) => {
    const deadline = new Date(startDate);

    deadline.setDate(deadline.getDate() + SLA_DAYS);

    return deadline;
};

// Calculate remaining time before deadline
const getRemainingSLA = (deadline) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);

    const difference = deadlineDate.getTime() - now.getTime();

    if (difference <= 0) {
        return {
            remainingMilliseconds: 0,
            remainingDays: 0,
            isOverdue: true
        };
    }

    return {
        remainingMilliseconds: difference,
        remainingDays: Math.ceil(
            difference / (1000 * 60 * 60 * 24)
        ),
        isOverdue: false
    };
};

// Determine current SLA status
const getSLAStatus = (deadline, currentDate = new Date()) => {
    const deadlineDate = new Date(deadline);

    if (Number.isNaN(deadlineDate.getTime())) {
        throw new Error("Invalid SLA deadline.");
    }

    if (currentDate > deadlineDate) {
        return "overdue";
    }

    return "within_sla";
};

module.exports = {
    SLA_DAYS,
    calculateSLADeadline,
    getRemainingSLA,
    getSLAStatus
};