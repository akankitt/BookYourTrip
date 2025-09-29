const mongoose = require('mongoose');
async function run(){
  await mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://appuser:PASS@cluster0.xxxx.mongodb.net/providerdb');
  const Train = mongoose.model('Train', new mongoose.Schema({}, { strict:false }), 'trains');
  const Schedule = mongoose.model('Schedule', new mongoose.Schema({}, { strict:false }), 'schedules');
  await Train.deleteMany({}); await Schedule.deleteMany({});
  const t1 = await Train.create({ name:'Express A', number:'EXA123', startStationCode:'NDLS', endStationCode:'BCT', coaches:[{coachId:'C1',type:'3A',totalSeats:64}] });
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate()+1); tomorrow.setHours(6,0,0,0);
  await Schedule.create({ trainId: t1._id, date:tomorrow, availableSeats:[{coachId:'C1',classType:'3A',seatsLeft:64,totalSeats:64}], basePrices:[{coachId:'C1',classType:'3A',price:1500}]});
  console.log('trains seeded'); process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
