import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Platform,
} from 'react-native';

const PLAYER = {
  name: 'Bohater',
  strength: 3,
  stamina: 20,
};

const heroImage = require('./assets/hero.png');

const ENEMY_IMAGES = {
  ork: require('./assets/ork.png'),
  goblin: require('./assets/goblin.png'),
  troll: require('./assets/troll.png'),
};

// For Android emulator, use 10.0.2.2 to access host machine's localhost
// For iOS simulator and web, localhost works
// For physical devices, use your computer's IP address
const getServerUrl = () => {
  if (Platform.OS === 'android') {
    return '10.0.2.2:3000';
  }
  return 'localhost:3000';
};

const SERVER_HOST = getServerUrl();
const API_BASE_URL = `http://${SERVER_HOST}`;
const WS_URL = `ws://${SERVER_HOST}`;

const rollDamage = (strength) => {
  const roll = Math.floor(Math.random() * 6) + 1;
  const rawDamage = (roll - 0.5) * strength;
  return Math.max(1, Math.floor(rawDamage));
};

export default function App() {
  const [enemy, setEnemy] = useState(null);
  const [playerStamina, setPlayerStamina] = useState(PLAYER.stamina);
  const [round, setRound] = useState(0);
  const [log, setLog] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef(null);

  // Fetch enemy data on component mount
  useEffect(() => {
    fetchEnemy();
  }, []);

  // WebSocket connection during combat
  useEffect(() => {
    if (enemy && !outcome && !wsConnected) {
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        setWsConnected(false);
      }
    };
  }, [enemy, outcome]);

  const fetchEnemy = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/enemy`);
      const enemyData = await response.json();
      
      setEnemy({
        ...enemyData,
        currentStamina: enemyData.stamina,
        image: ENEMY_IMAGES[enemyData.image] || ENEMY_IMAGES.ork,
      });
      setLoading(false);
      setLog([`Przeciwnik ${enemyData.name} pojawił się!`]);
    } catch (error) {
      console.error('Error fetching enemy:', error);
      setLog([`Błąd pobierania przeciwnika: ${error.message}`]);
      // Fallback to local enemy if server fails
      const fallbackEnemy = {
        name: 'Ork',
        strength: 3,
        stamina: 18,
        currentStamina: 18,
        image: ENEMY_IMAGES.ork,
      };
      setEnemy(fallbackEnemy);
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setWsConnected(true);
        setLog((prev) => [...prev, 'Połączono z serwerem WebSocket.']);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'randomEvent') {
            handleRandomEvent(data);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setLog((prev) => [...prev, 'Błąd połączenia WebSocket.']);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setWsConnected(false);
        if (!outcome) {
          setLog((prev) => [...prev, 'Rozłączono z serwerem WebSocket.']);
        }
      };
    } catch (error) {
      console.error('Error connecting WebSocket:', error);
      setLog((prev) => [...prev, `Błąd połączenia WebSocket: ${error.message}`]);
    }
  };

  const handleRandomEvent = (eventData) => {
    if (!enemy || outcome) return;

    setLog((prev) => [...prev, eventData.message]);

    if (eventData.event === 'strength') {
      setEnemy((prev) => ({
        ...prev,
        strength: prev.strength + eventData.boost,
      }));
    } else if (eventData.event === 'stamina') {
      setEnemy((prev) => ({
        ...prev,
        stamina: prev.stamina + eventData.boost,
        currentStamina: prev.currentStamina + eventData.boost,
      }));
    }
  };

  const heroStats = useMemo(
    () => `Siła: ${PLAYER.strength}\nWytrzymałość: ${playerStamina}/${PLAYER.stamina}`,
    [playerStamina],
  );

  const enemyStats = useMemo(
    () =>
      enemy
        ? `Siła: ${enemy.strength}\nWytrzymałość: ${enemy.currentStamina}/${enemy.stamina}`
        : '',
    [enemy],
  );

  const handleRound = useCallback(() => {
    if (outcome || !enemy) {
      return;
    }

    const nextRound = round + 1;
    const playerDamage = rollDamage(PLAYER.strength);
    const enemyAfterHit = Math.max(0, enemy.currentStamina - playerDamage);

    const roundEvents = [
      `Runda ${nextRound}: ${PLAYER.name} zadaje ${playerDamage} obrażeń.`,
    ];

    if (enemyAfterHit <= 0) {
      setEnemy((prev) => ({
        ...prev,
        currentStamina: 0,
      }));
      setRound(nextRound);
      setLog((prev) => [
        ...prev,
        ...roundEvents,
        `${enemy.name} został pokonany.`,
      ]);
      setOutcome('win');
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        setWsConnected(false);
      }
      return;
    }

    const enemyDamage = rollDamage(enemy.strength);
    const playerAfterHit = Math.max(0, playerStamina - enemyDamage);

    roundEvents.push(
      `${enemy.name} zadaje ${enemyDamage} obrażeń ${PLAYER.name.toLowerCase()}.`,
    );

    if (playerAfterHit <= 0) {
      setEnemy((prev) => ({
        ...prev,
        currentStamina: enemyAfterHit,
      }));
      setPlayerStamina(0);
      setRound(nextRound);
      setLog((prev) => [
        ...prev,
        ...roundEvents,
        `${PLAYER.name} został pokonany.`,
      ]);
      setOutcome('lose');
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        setWsConnected(false);
      }
      return;
    }

    setEnemy((prev) => ({
      ...prev,
      currentStamina: enemyAfterHit,
    }));
    setPlayerStamina(playerAfterHit);
    setRound(nextRound);
    setLog((prev) => [...prev, ...roundEvents]);
  }, [enemy, outcome, playerStamina, round]);

  const resetFight = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setWsConnected(false);
    }
    fetchEnemy();
    setPlayerStamina(PLAYER.stamina);
    setRound(0);
    setLog([]);
    setOutcome(null);
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#7bd88f" />
        <Text style={styles.loadingText}>Ładowanie przeciwnika...</Text>
      </View>
    );
  }

  if (!enemy) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <Text style={styles.errorText}>Nie udało się załadować przeciwnika</Text>
        <Button title="Spróbuj ponownie" onPress={fetchEnemy} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.title}>Laboratorium 7 - Komunikacja sieciowa</Text>
      {wsConnected && (
        <Text style={styles.wsStatus}>WebSocket: Połączono</Text>
      )}
      <View style={styles.cards}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{PLAYER.name}</Text>
          <Image source={heroImage} style={styles.enemyImage} />
          <Text style={styles.statsText}>{heroStats}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{enemy.name}</Text>
          <Image source={enemy.image} style={styles.enemyImage} />
          <Text style={styles.statsText}>{enemyStats}</Text>
        </View>
      </View>
      <Text style={styles.roundText}>Runda: {round}</Text>
      {outcome ? (
        <Text style={[styles.outcomeText, outcome === 'win' ? styles.win : styles.lose]}>
          {outcome === 'win' ? 'Zwycięstwo!' : 'Porażka...'}
        </Text>
      ) : (
        <Text style={styles.hintText}>Naciśnij przycisk, aby wymienić ciosy.</Text>
      )}
      <View style={styles.buttons}>
        <Button title="Wymiana ciosów" onPress={handleRound} disabled={!!outcome} />
        <Button title="Resetuj walkę" onPress={resetFight} />
      </View>
      <Text style={styles.historyTitle}>Historia walki</Text>
      <ScrollView style={styles.history} contentContainerStyle={styles.historyContent}>
        {log.map((entry, index) => (
          <Text key={`${entry}-${index}`} style={styles.historyItem}>
            {entry}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1323',
    paddingTop: 60,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#f0f4ff',
    textAlign: 'center',
    marginBottom: 24,
  },
  wsStatus: {
    fontSize: 12,
    color: '#7bd88f',
    textAlign: 'center',
    marginBottom: 8,
  },
  cards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#1e2538',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f8f9ff',
    marginBottom: 8,
    textAlign: 'center',
  },
  statsText: {
    fontSize: 15,
    color: '#d8dcff',
    textAlign: 'center',
    lineHeight: 20,
  },
  enemyImage: {
    width: 80,
    height: 80,
    alignSelf: 'center',
    marginBottom: 8,
  },
  roundText: {
    marginTop: 12,
    fontSize: 16,
    color: '#c7d2ff',
    textAlign: 'center',
  },
  hintText: {
    marginTop: 8,
    fontSize: 14,
    color: '#9aa7d9',
    textAlign: 'center',
  },
  outcomeText: {
    marginTop: 12,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  win: {
    color: '#7bd88f',
  },
  lose: {
    color: '#ff6b6b',
  },
  buttons: {
    marginTop: 16,
    gap: 12,
  },
  historyTitle: {
    marginTop: 24,
    fontSize: 16,
    color: '#f0f4ff',
    fontWeight: '600',
  },
  history: {
    marginTop: 12,
    backgroundColor: '#1a2032',
    borderRadius: 12,
    maxHeight: 200,
  },
  historyContent: {
    padding: 16,
    gap: 8,
  },
  historyItem: {
    color: '#d8dcff',
    fontSize: 14,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#d8dcff',
    textAlign: 'center',
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ff6b6b',
    textAlign: 'center',
  },
});

