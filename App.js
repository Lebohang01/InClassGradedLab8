
import React, { useState, useEffect, createContext, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, addDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';


const firebaseConfig = {
  apiKey: 'AIzaSyA5kC6thHo0c23YG4AR9SHwkJycD23t_gI',
  authDomain: '',
  projectId: 'inclassgradedlab8',
  storageBucket: 'inclassgradedlab8.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: ''
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const ProjectContext = createContext();
const useProject = () => useContext(ProjectContext);

function ProjectsScreen({ navigation }) {
  const [projects, setProjects] = useState([]);
  const { setSelectedProject } = useProject();

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'projects'), snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      setProjects(list);
    });
    return () => unsub();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Projects</Text>
      <FlatList
        data={projects}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => { setSelectedProject(item); navigation.navigate('Tasks'); }}>
            <Text>{item.name}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text>No projects yet.</Text>}
      />
    </View>
  );
}

function TasksScreen({ navigation }) {
  const { selectedProject, setSelectedProject } = useProject();
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    if (!selectedProject) { navigation.navigate('Projects'); return; }

    const unsubProject = onSnapshot(doc(db, 'projects', selectedProject.id), snap => {
      if (!snap.exists()) {
        Alert.alert('Project deleted');
        setSelectedProject(null);
        navigation.navigate('Projects');
      }
    });

    const unsubTasks = onSnapshot(collection(db, 'projects', selectedProject.id, 'tasks'), snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      setTasks(list);
    });

    return () => { unsubProject(); unsubTasks(); };
  }, [selectedProject]);

  const addTask = async () => {
    if (!newTask.trim()) return;
    await addDoc(collection(db, 'projects', selectedProject.id, 'tasks'), { text: newTask, createdAt: serverTimestamp() });
    setNewTask('');
  };

  const deleteTask = async (id) => {
    await deleteDoc(doc(db, 'projects', selectedProject.id, 'tasks', id));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>{selectedProject?.name} - Tasks</Text>
      {tasks.length === 0 ? <Text>No tasks found for this project.</Text> : null}
      <FlatList
        data={tasks}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text>{item.text}</Text>
            <Button title="X" onPress={() => deleteTask(item.id)} />
          </View>
        )}
      />
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <TextInput
          value={newTask}
          onChangeText={setNewTask}
          placeholder="New task"
          style={styles.input}
        />
        <Button title="Add" onPress={addTask} />
      </View>
    </View>
  );
}

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function TasksStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tasks" component={TasksScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [selectedProject, setSelectedProject] = useState(null);

  return (
    <ProjectContext.Provider value={{ selectedProject, setSelectedProject }}>
      <NavigationContainer>
        <Tab.Navigator>
          <Tab.Screen name="Projects" component={ProjectsScreen} />
          <Tab.Screen name="TasksStack" component={TasksStack} options={{ title: 'Tasks' }} />
        </Tab.Navigator>
      </NavigationContainer>
    </ProjectContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  item: { padding: 10, borderWidth: 1, marginBottom: 5, flexDirection: 'row', justifyContent: 'space-between' },
  input: { flex: 1, borderWidth: 1, padding: 8, marginRight: 8 }
});
