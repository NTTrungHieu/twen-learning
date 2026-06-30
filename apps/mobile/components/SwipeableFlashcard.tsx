import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { IWord } from '@twen-learning/shared';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = 0.25 * SCREEN_WIDTH;

interface FlashcardProps {
  word: IWord;
  onSwipeLeft: () => void;  // Quên từ / Chưa thuộc (Forgot)
  onSwipeRight: () => void; // Đã nhớ / Đã thuộc (Remembered)
  onPlayAudio?: () => void;
}

export const SwipeableFlashcard: React.FC<FlashcardProps> = ({
  word,
  onSwipeLeft,
  onSwipeRight,
  onPlayAudio,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  // 1. Quản lý hoạt ảnh di chuyển/vuốt (Swipe Gestures) bằng PanResponder
  const swipeAnim = useRef(new Animated.ValueXY()).current;

  // 2. Quản lý hoạt ảnh lật mặt thẻ 3D (3D Flip Animation)
  const flipAnim = useRef(new Animated.Value(0)).current;

  // Cấu hình cử chỉ vuốt
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        // Chỉ cho phép vuốt thẻ theo phương ngang
        swipeAnim.setValue({ x: gestureState.dx, y: 0 });
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > SWIPE_THRESHOLD) {
          // Vuốt sang phải thành công -> Đã thuộc
          Animated.timing(swipeAnim, {
            toValue: { x: SCREEN_WIDTH * 1.5, y: 0 },
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            resetCard();
            onSwipeRight();
          });
        } else if (gestureState.dx < -SWIPE_THRESHOLD) {
          // Vuốt sang trái thành công -> Chưa thuộc
          Animated.timing(swipeAnim, {
            toValue: { x: -SCREEN_WIDTH * 1.5, y: 0 },
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            resetCard();
            onSwipeLeft();
          });
        } else {
          // Vuốt chưa đủ lực -> Trả thẻ về tâm một cách êm ái
          Animated.spring(swipeAnim, {
            toValue: { x: 0, y: 0 },
            friction: 5,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Hàm lật mặt thẻ 3D xoay quanh trục Y
  const toggleFlip = () => {
    const toValue = isFlipped ? 0 : 180;
    Animated.spring(flipAnim, {
      toValue,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start(() => {
      setIsFlipped(!isFlipped);
    });
  };

  const resetCard = () => {
    swipeAnim.setValue({ x: 0, y: 0 });
    flipAnim.setValue(0);
    setIsFlipped(false);
  };

  // 3. Interpolation cho hiệu ứng lật 3D (Xoay 180 độ)
  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  // Hiệu ứng mờ dần/hiện lên tương ứng với vị trí vuốt
  const rotateSign = swipeAnim.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  const frontAnimatedStyle = {
    transform: [{ rotateY: frontInterpolate }],
  };

  const backAnimatedStyle = {
    transform: [{ rotateY: backInterpolate }],
  };

  const swipeCardStyle = {
    transform: [
      { translateX: swipeAnim.x },
      { rotate: rotateSign },
    ],
  };

  return (
    <View style={styles.container}>
      {/* Container Thẻ hỗ trợ Vuốt */}
      <Animated.View
        style={[styles.cardContainer, swipeCardStyle]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={toggleFlip}
          style={styles.touchableCard}
        >
          {/* MẶT TRƯỚC (Front of Card) */}
          <Animated.View style={[styles.card, styles.frontCard, frontAnimatedStyle]}>
            <View style={styles.badgeContainer}>
              <Text style={styles.levelBadge}>{word.difficultyLevel}</Text>
            </View>
            
            <Text style={styles.wordText}>{word.word}</Text>
            <Text style={styles.phoneticText}>{word.phonetic}</Text>

            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation(); // Ngăn hành vi lật thẻ khi click nghe audio
                if (onPlayAudio) onPlayAudio();
              }}
              style={styles.audioButton}
            >
              <Text style={styles.audioText}>🔊 Phát âm</Text>
            </TouchableOpacity>

            <Text style={styles.hintTap}>💡 Chạm nhẹ để xem định nghĩa</Text>
          </Animated.View>

          {/* MẶT SAU (Back of Card) */}
          <Animated.View
            style={[
              styles.card,
              styles.backCard,
              backAnimatedStyle,
              { backfaceVisibility: 'hidden' },
            ]}
          >
            <Text style={styles.posText}>({word.partOfSpeech})</Text>
            <Text style={styles.meaningText}>{word.meaningVi}</Text>
            
            {word.definitionEn && (
              <Text style={styles.defText}>{word.definitionEn}</Text>
            )}

            <View style={styles.divider} />

            <View style={styles.exampleContainer}>
              <Text style={styles.exampleLabel}>Ví dụ thực tế:</Text>
              <Text style={styles.exampleEn}>"{word.exampleEn}"</Text>
              <Text style={styles.exampleVi}>{word.exampleVi}</Text>
            </View>

            <Text style={styles.swipeHint}>👈 Vuốt sang TRÁI nếu quên | Vuốt sang PHẢI nếu thuộc 👉</Text>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  cardContainer: {
    width: SCREEN_WIDTH * 0.85,
    height: 480,
  },
  touchableCard: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 24,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  frontCard: {
    zIndex: 1,
  },
  backCard: {
    zIndex: 0,
  },
  badgeContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  levelBadge: {
    fontWeight: '700',
    color: '#0F172A',
    fontSize: 14,
  },
  wordText: {
    fontSize: 38,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  phoneticText: {
    fontSize: 20,
    color: '#64748B',
    marginBottom: 30,
    fontFamily: 'sans-serif-light',
  },
  audioButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 99,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  audioText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  hintTap: {
    position: 'absolute',
    bottom: 24,
    color: '#94A3B8',
    fontSize: 14,
  },
  posText: {
    fontSize: 16,
    fontStyle: 'italic',
    color: '#64748B',
    marginBottom: 6,
  },
  meaningText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#10B981',
    marginBottom: 12,
    textAlign: 'center',
  },
  defText: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  exampleContainer: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  exampleLabel: {
    fontWeight: '700',
    color: '#64748B',
    fontSize: 12,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  exampleEn: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 6,
  },
  exampleVi: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  swipeHint: {
    position: 'absolute',
    bottom: 16,
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
});
export default SwipeableFlashcard;
