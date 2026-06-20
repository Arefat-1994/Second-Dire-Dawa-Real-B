const supabase = require('./server/config/db');
const bcrypt = require('bcryptjs');

async function createAdmins() {
  console.log('🚀 Starting Admin Creation Script (via Supabase JS API)...');
  
  try {
    const password = 'admin123';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const admins = [
      {
        name: 'System Administrator',
        email: 'admin@ddrems.com',
        role: 'admin'
      },
      {
        name: 'Super System Admin',
        email: 'systemadmin@ddrems.com',
        role: 'system_admin'
      },
      {
        name: 'Property Administrator',
        email: 'propertyadmin@ddrems.com',
        role: 'property_admin'
      }
    ];

    for (const admin of admins) {
      console.log(`Checking for ${admin.email}...`);
      
      const { data: existingUser, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('email', admin.email)
        .maybeSingle();

      if (checkError) {
        console.error(`Error checking user ${admin.email}:`, checkError.message);
        continue;
      }

      if (!existingUser) {
        console.log(`Inserting ${admin.role}...`);
        const { data: newUser, error: insertError } = await supabase
          .from('users')
          .insert({
            name: admin.name,
            email: admin.email,
            password: hashedPassword,
            role: admin.role,
            profile_approved: true,
            profile_completed: true,
            status: 'active'
          })
          .select('id')
          .single();

        if (insertError) {
          console.error(`Error inserting ${admin.role}:`, insertError.message);
        } else {
          console.log(`✅ ${admin.role} created with ID: ${newUser.id}`);
        }
      } else {
        console.log(`ℹ️ ${admin.role} (${admin.email}) already exists. Updating role and status...`);
        const { error: updateError } = await supabase
          .from('users')
          .update({
            role: admin.role,
            status: 'active',
            profile_approved: true,
            profile_completed: true
          })
          .eq('email', admin.email);

        if (updateError) {
          console.error(`Error updating ${admin.role}:`, updateError.message);
        } else {
          console.log(`✅ Updated ${admin.role} account.`);
        }
      }
    }

    console.log('\n✅ Admin accounts setup complete!');
    console.log('\nCredentials:');
    console.log('Email: admin@ddrems.com / Password: ' + password);
    console.log('Email: systemadmin@ddrems.com / Password: ' + password);
    console.log('Email: propertyadmin@ddrems.com / Password: ' + password);

  } catch (err) {
    console.error('\n❌ CRITICAL ERROR:', err.message);
  }
}

createAdmins();
