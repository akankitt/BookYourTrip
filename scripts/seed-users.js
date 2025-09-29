const mongoose = require('mongoose'), bcrypt = require('bcrypt');
async function run(){
  await mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://appuser:PASS@cluster0.xxxx.mongodb.net/authdb');
  const User = mongoose.model('User', new mongoose.Schema({ email:String, passwordHash:String, name:String, role:String }));
  await User.deleteMany({});
  const h1 = await bcrypt.hash('buyerpass',10), h2 = await bcrypt.hash('providerpass',10);
  await User.insertMany([{ email:'buyer1@ex.com', passwordHash:h1, name:'Buyer 1', role:'buyer' }, { email:'provider1@ex.com', passwordHash:h2, name:'Prov 1', role:'provider' }]);
  console.log('users seeded'); process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
