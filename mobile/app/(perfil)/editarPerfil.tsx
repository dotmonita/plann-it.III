import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase';
import { AppColors } from '../../constants/theme';

export default function EditarPerfilScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [correo, setCorreo] = useState('');
  const [nombre, setNombre] = useState('');
  const [biografia, setBiografia] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState('https://cdn-icons-png.flaticon.com/512/3135/3135715.png');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        setCorreo(user.email || '');

        const { data } = await supabase
          .from('usuario')
          .select('usuario_nombre, usuario_correo, usuario_bio, usuario_foto')
          .eq('usuario_id', user.id)
          .single();

        if (data) {
          const usuarioData = data as any;
          if (usuarioData.usuario_nombre) setNombre(usuarioData.usuario_nombre);
          if (usuarioData.usuario_correo) setCorreo(usuarioData.usuario_correo);
          if (usuarioData.usuario_bio) setBiografia(usuarioData.usuario_bio);
          if (usuarioData.usuario_foto) setFotoPerfil(usuarioData.usuario_foto);
        }
      }
    } catch (error) {
      console.log('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const seleccionarFoto = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos para cambiar la imagen de perfil.');
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!resultado.canceled && resultado.assets[0].uri) {
      setFotoPerfil(resultado.assets[0].uri);
    }
  };

  const guardarCambios = async () => {
    if (!userId) return;
    setGuardando(true);
    try {
      const { error } = await supabase
        .from('usuario')
        .upsert({
          usuario_id: userId,
          usuario_correo: correo,
          usuario_nombre: nombre,
          usuario_bio: biografia,
          usuario_foto: fotoPerfil,
        } as any);

      if (error) {
        throw error;
      }

      Alert.alert('Éxito', 'Perfil actualizado correctamente');
      router.replace('/perfil');
    } catch (error: any) {
      console.log('Error al guardar:', error);
      Alert.alert('Error', error.message || 'No se pudieron guardar los cambios');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color={AppColors.brand} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        
        {/* BOTÓN REGRESAR */}
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.replace('/perfil')}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={24} color={AppColors.text} />
        </TouchableOpacity>

        <Text style={styles.title}>Editar Perfil</Text>

        {/* FOTO DE PERFIL */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={seleccionarFoto} activeOpacity={0.8} style={styles.avatarContainer}>
            <Image source={{ uri: fotoPerfil }} style={styles.avatar} />
            <View style={styles.cameraIconBadge}>
              <Ionicons name="camera" size={18} color={AppColors.surface} />
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={seleccionarFoto} style={styles.changePhotoButton}>
            <Text style={styles.changePhotoText}>Cambiar foto de perfil</Text>
          </TouchableOpacity>
        </View>

        {/* NOMBRE DE USUARIO */}
        <Text style={styles.label}>Nombre de usuario</Text>
        <TextInput
          style={styles.input}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Tu nombre"
          placeholderTextColor={AppColors.textMuted}
        />

        {/* BIOGRAFÍA */}
        <Text style={styles.label}>Biografía</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={biografia}
          onChangeText={setBiografia}
          placeholder="Escribe algo sobre ti..."
          placeholderTextColor={AppColors.textMuted}
          multiline
          numberOfLines={4}
        />

        {/* BOTÓN GUARDAR */}
        <TouchableOpacity 
          style={styles.saveButton} 
          onPress={guardarCambios}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color={AppColors.surface} />
          ) : (
            <Text style={styles.saveButtonText}>Guardar Cambios</Text>
          )}
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AppColors.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AppColors.background,
    paddingVertical: 30,
  },
  card: {
    backgroundColor: AppColors.surface,
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.border,
    width: '90%',
    maxWidth: 520,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: 15,
    left: 15,
    zIndex: 999,
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: AppColors.text,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: AppColors.brand,
  },
  cameraIconBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: AppColors.brand,
    padding: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: AppColors.surface,
  },
  changePhotoButton: {
    marginTop: 10,
  },
  changePhotoText: {
    color: AppColors.brand,
    fontWeight: '700',
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: AppColors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: AppColors.surface,
    color: AppColors.text,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: AppColors.brand,
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 25,
    alignItems: 'center',
  },
  saveButtonText: {
    color: AppColors.surface,
    fontWeight: '700',
    fontSize: 16,
  },
});