import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import TaskFormModal from './src/components/TaskFormModal';
import TaskItem from './src/components/TaskItem';
import {
  addTask,
  deleteTask,
  getTableInfo,
  getTasks,
  initTasksDb,
  seedTasksIfEmpty,
  toggleTaskDone,
  updateTask,
} from './src/db/tasksDb';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'TODO' | 'DONE'
  const [dbMode, setDbMode] = useState('sqlite');
  const [schemaInfo, setSchemaInfo] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [bannerError, setBannerError] = useState('');

  const reload = useCallback(() => {
    setTasks(getTasks({ search, status: statusFilter }));
  }, [search, statusFilter]);

  useEffect(() => {
    const info = initTasksDb();
    setDbMode(info.mode);
    setBannerError(info.warning || '');
    seedTasksIfEmpty();
    setSchemaInfo(getTableInfo());
    setTasks(getTasks({ search: '', status: 'ALL' }));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleSaveTask = (payload) => {
    try {
      if (editingTask) {
        updateTask(editingTask.id, payload);
      } else {
        addTask(payload);
      }
      setBannerError('');
      setModalVisible(false);
      setEditingTask(null);
      reload();
    } catch (err) {
      const msg = err?.message || 'Không thể lưu công việc.';
      setBannerError(msg);
      Alert.alert('Lỗi dữ liệu', msg);
    }
  };

  const handleDelete = (id) => {
    deleteTask(id);
    reload();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>TH03 — Công việc SQLite</Text>
            <Text style={styles.subtitle}>
              Chế độ: {dbMode} • {tasks.length} công việc • {schemaInfo.length} cột bảng
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setEditingTask(null);
              setModalVisible(true);
            }}
          >
            <Text style={styles.addText}>+ Thêm</Text>
          </TouchableOpacity>
        </View>

        {bannerError ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{bannerError}</Text>
          </View>
        ) : null}

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm kiếm theo tên hoặc mô tả..."
          placeholderTextColor="#94a3b8"
          style={styles.search}
        />

        <View style={styles.filterRow}>
          {[
            ['ALL', 'Tất cả'],
            ['TODO', 'Đang làm'],
            ['DONE', 'Hoàn thành'],
          ].map(([key, label]) => (
            <TouchableOpacity
              key={key}
              style={[styles.filterChip, statusFilter === key && styles.filterActive]}
              onPress={() => setStatusFilter(key)}
            >
              <Text
                style={[styles.filterText, statusFilter === key && styles.filterTextActive]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={tasks}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TaskItem
              task={item}
              onToggle={(t) => {
                toggleTaskDone(t.id, t.done);
                reload();
              }}
              onEdit={(t) => {
                setEditingTask(t);
                setModalVisible(true);
              }}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Không có công việc phù hợp.</Text>
          }
        />

        <TaskFormModal
          visible={modalVisible}
          initialTask={editingTask}
          onClose={() => {
            setModalVisible(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { flex: 1, padding: 16, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  subtitle: { fontSize: 12, color: '#475569', fontWeight: '600' },
  addBtn: { backgroundColor: '#0f766e', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  addText: { color: '#ffffff', fontWeight: '700' },
  warningBox: { backgroundColor: '#fef3c7', borderRadius: 10, padding: 10 },
  warningText: { color: '#92400e', fontSize: 12, fontWeight: '700' },
  search: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  filterText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  filterTextActive: { color: '#ffffff' },
  list: { gap: 10, paddingBottom: 24 },
  empty: { textAlign: 'center', color: '#64748b', marginTop: 24 },
});