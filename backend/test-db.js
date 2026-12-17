require("dotenv").config();

const prisma = require("./src/config/prisma");

async function testDatabase() {
    try {
        const result = await prisma.$queryRaw`SELECT 1`;

        console.log("Database connection successful!");
        console.log(result);
    } catch (error) {
        console.error("Database connection failed:");
        console.error(error.message);
    } finally {
        await prisma.$disconnect();
    }
}

testDatabase();