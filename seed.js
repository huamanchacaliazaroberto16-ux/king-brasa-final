// seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Menu = require('./models/Menu');

const connectDB = require('./config/database');

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('🌱 Limpiando base de datos...');
    await User.deleteMany({});
    await Menu.deleteMany({});

    console.log('👤 Creando usuario administrador...');
    const hashedPassword = await bcrypt.hash('123456789', 10);
    await User.create({
      name: 'Administrador',
      email: 'kingbrasa_admin',
      password: hashedPassword,
      admin: true
    });

    console.log('🍗 Agregando platos al menú...');
    const platos = [
      {
        cat: "Pollos",
        nombre: "Pollo Entero a la Brasa",
        precio: 45,
        img: "imagenes/pollo_entero.jpg",
        descripcion: "Pollo entero marinado con especias secretas"
      },
      {
        cat: "Pollos",
        nombre: "1/2 Pollo a la Brasa",
        precio: 25,
        img: "imagenes/medio_pollo.jpg",
        descripcion: "Medio pollo con papas fritas y ensalada"
      },
      {
        cat: "Pollos",
        nombre: "1/4 Pollo a la Brasa",
        precio: 15,
        img: "imagenes/cuarto_pollo.jpg",
        descripcion: "Cuarto de pollo con papas y ensalada"
      },
      {
        cat: "Entradas",
        nombre: "Causa Limeña",
        precio: 18,
        img: "https://cdn0.recetasgratis.net/es/posts/8/6/2/causa_limena_31268_600_square.jpg",
        descripcion: "Deliciosa causa limeña con pollo y palta"
      },
      {
        cat: "Entradas",
        nombre: "Papa a la Huancaína",
        precio: 12,
        img: "imagenes/papa_huancaina.jpg",
        descripcion: "Papas bañadas en crema de ají amarillo"
      },
      {
        cat: "Parrillas",
        nombre: "Anticuchos",
        precio: 22,
        img: "imagenes/anticuchos.jpg",
        descripcion: "Brochetas de corazón marinadas"
      },
      {
        cat: "Parrillas",
        nombre: "Parrilla Mixta",
        precio: 65,
        img: "imagenes/parrilla.jpg",
        descripcion: "Combinación de carnes a la parrilla"
      },
      {
        cat: "Bebidas",
        nombre: "Chicha Morada",
        precio: 8,
        img: "https://perucomidas.com/wp-content/uploads/2024/04/chicha-morada-Peru-Comidas.png",
        descripcion: "Refrescante bebida natural de maíz morado"
      },
      {
        cat: "Bebidas",
        nombre: "Inca Kola 1.5L",
        precio: 7,
        img: "imagenes/inca_kola.jpg",
        descripcion: "La bebida del Perú"
      },
      {
        cat: "Bebidas",
        nombre: "Limonada Frozen",
        precio: 10,
        img: "imagenes/limonada.jpg",
        descripcion: "Limonada helada refrescante"
      },
      {
        cat: "Postres",
        nombre: "Suspiro Limeño",
        precio: 12,
        img: "imagenes/suspiro.jpg",
        descripcion: "Postre cremoso con merengue de vino oporto"
      },
      {
        cat: "Postres",
        nombre: "Mazamorra Morada",
        precio: 8,
        img: "https://cdn0.recetasgratis.net/es/posts/1/9/6/mazamorra_morada_facil_16691_600.jpg",
        descripcion: "Postre tradicional de maíz morado y frutas secas"
      }
    ];

    await Menu.insertMany(platos);

    console.log('✅ Base de datos poblada exitosamente');
    console.log('📊 Resumen:');
    console.log(`   - Usuarios creados: 1 (Admin)`);
    console.log(`   - Platos agregados: ${platos.length}`);
    console.log('\n🔐 Credenciales de Admin:');
    console.log('   Email: kingbrasa_admin');
    console.log('   Contraseña: 123456789');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al poblar base de datos:', error);
    process.exit(1);
  }
};

seedDatabase();