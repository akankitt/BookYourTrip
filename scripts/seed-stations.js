const mongoose = require('mongoose');

async function seedStations() {
  try {
    // Connect to provider database
    await mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://shauryasharma370_db_user:FEFJjNldR8SGBi85@cs455-cluster.dnhi6mb.mongodb.net/IRCTC?retryWrites=true&w=majority&appName=CS455-cluster');
    
    const Station = mongoose.model('Station', new mongoose.Schema({
      code: { type: String, unique: true, required: true },
      name: { type: String, required: true },
      city: { type: String, required: true },
      timezone: { type: String, required: true },
      zone: { type: String, required: true, enum: ["North", "South", "Central", "East", "West", "North-East"] }
    }, { strict: false }), 'stations');

    // Clear existing stations
    await Station.deleteMany({});

    // Create common Indian railway stations
    const stations = [
      { code: 'NDLS', name: 'New Delhi Railway Station', city: 'New Delhi', timezone: 'Asia/Kolkata', zone: 'North' },
      { code: 'BCT', name: 'Mumbai Central', city: 'Mumbai', timezone: 'Asia/Kolkata', zone: 'West' },
      { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', timezone: 'Asia/Kolkata', zone: 'East' },
      { code: 'MAS', name: 'Chennai Central', city: 'Chennai', timezone: 'Asia/Kolkata', zone: 'South' },
      { code: 'SBC', name: 'Bangalore City', city: 'Bangalore', timezone: 'Asia/Kolkata', zone: 'South' },
      { code: 'PUNE', name: 'Pune Junction', city: 'Pune', timezone: 'Asia/Kolkata', zone: 'Central' },
      { code: 'AGR', name: 'Agra Cantt', city: 'Agra', timezone: 'Asia/Kolkata', zone: 'North' },
      { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', timezone: 'Asia/Kolkata', zone: 'North' },
      { code: 'LKO', name: 'Lucknow Junction', city: 'Lucknow', timezone: 'Asia/Kolkata', zone: 'North' },
      { code: 'PNBE', name: 'Patna Junction', city: 'Patna', timezone: 'Asia/Kolkata', zone: 'East' },
      { code: 'BBS', name: 'Bhubaneswar', city: 'Bhubaneswar', timezone: 'Asia/Kolkata', zone: 'East' },
      { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', timezone: 'Asia/Kolkata', zone: 'South' },
      { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', timezone: 'Asia/Kolkata', zone: 'West' },
      { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', timezone: 'Asia/Kolkata', zone: 'North' },
      { code: 'GWL', name: 'Gwalior Junction', city: 'Gwalior', timezone: 'Asia/Kolkata', zone: 'Central' },
      // Additional stations for your route
      { code: 'SC', name: 'Secunderabad Junction', city: 'Secunderabad', timezone: 'Asia/Kolkata', zone: 'South' },
      { code: 'CSTM', name: 'Mumbai Chhatrapati Shivaji Terminus', city: 'Mumbai', timezone: 'Asia/Kolkata', zone: 'West' },
      { code: 'KOP', name: 'Kolhapur', city: 'Kolhapur', timezone: 'Asia/Kolkata', zone: 'Central' },
      { code: 'NGP', name: 'Nagpur Junction', city: 'Nagpur', timezone: 'Asia/Kolkata', zone: 'Central' },
      { code: 'BPL', name: 'Bhopal Junction', city: 'Bhopal', timezone: 'Asia/Kolkata', zone: 'Central' }
    ];

    await Station.insertMany(stations);
    console.log(`✅ Successfully seeded ${stations.length} stations`);
    
    // List seeded stations
    stations.forEach(station => {
      console.log(`  ${station.code} - ${station.name}, ${station.city}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding stations:', error);
    process.exit(1);
  }
}

seedStations();
