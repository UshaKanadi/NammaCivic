
const cron = require("node-cron");
const {
    processOverdueComplaints
} = require("./slaService");

// Run SLA checking once every hour
const startSLAScheduler = () => {
    cron.schedule("0 * * * *", async () => {
        console.log("Running scheduled SLA check...");

        try {
            const result = await processOverdueComplaints();

            console.log(
                "SLA check completed:",
                result.message
            );
        } catch (error) {
            console.error(
                "Scheduled SLA check failed:",
                error.message
            );
        }
    });

    console.log("SLA scheduler started. Runs every hour.");
};

module.exports = startSLAScheduler;
