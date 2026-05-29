const { Client } = require('pg');

async function setup() {
  const client = new Client({
    user: 'postgres',
    host: 'db.udzrohaozuodsdkbpohd.supabase.co',
    database: 'postgres',
    password: 'zDy%3V@ekPbVC#*',
    port: 5432,
    ssl: {
      rejectUnauthorized: false
    }
  });
  
  try {
    console.log('Connecting to remote Supabase PostgreSQL database...');
    await client.connect();
    console.log('Connected successfully!');
    
    // Create Users table
    console.log('Creating "users" table if not exists...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        role VARCHAR(50),
        subscription_activated_at TIMESTAMP WITH TIME ZONE,
        role_expiry TIMESTAMP WITH TIME ZONE
      );
    `);
    console.log('"users" table created!');
    
    // Create Reports table
    console.log('Creating "reports" table if not exists...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        username VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('"reports" table created!');
    
  } catch (err) {
    console.error('Error during database schema setup:', err);
  } finally {
    await client.end();
    console.log('Database connection closed.');
  }
}

setup();
