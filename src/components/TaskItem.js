import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const isDone = Boolean(task.done);

  return (
    <View style={[styles.card, isDone && styles.cardDone]}>
      <TouchableOpacity style={styles.checkArea} onPress={() => onToggle(task)}>
        <Text style={styles.checkbox}>{isDone ? '☑' : '☐'}</Text>
        <View style={styles.info}>
          <Text style={[styles.title, isDone && styles.strike]} numberOfLines={1}>
            {task.title}
          </Text>
          {task.description ? (
            <Text style={styles.desc} numberOfLines={2}>
              {task.description}
            </Text>
          ) : null}
          <Text style={styles.meta}>
            Ưu tiên: {task.priority} • Cập nhật: {task.updated_at}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(task)}>
          <Text style={styles.btnText}>Sửa</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.delBtn} onPress={() => onDelete(task.id)}>
          <Text style={styles.delText}>Xóa</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardDone: { backgroundColor: '#f8fafc', opacity: 0.85 },
  checkArea: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  checkbox: { fontSize: 20, color: '#0f766e', marginTop: 1 },
  info: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  strike: { textDecorationLine: 'line-through', color: '#64748b' },
  desc: { fontSize: 13, color: '#475569' },
  meta: { fontSize: 11, color: '#94a3b8' },
  actions: { gap: 6 },
  editBtn: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnText: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  delBtn: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  delText: { fontSize: 12, fontWeight: '700', color: '#b91c1c' },
});